import { beforeEach, describe, expect, it, vi } from 'vitest';

// Stub Dexie modules — the store imports them but history tests don't exercise
// persistence at all. We mock before importing the store.
vi.mock('../db/dexie', () => ({
  deleteTreeById: vi.fn(async () => {}),
  getActiveTreeId: vi.fn(() => null),
  listTrees: vi.fn(async () => []),
  loadTreeById: vi.fn(async () => null),
  saveTree: vi.fn(async () => {}),
  setActiveTreeId: vi.fn(() => {}),
}));
vi.mock('../db/media', () => ({
  deleteBlob: vi.fn(async () => {}),
  deleteBlobs: vi.fn(async () => {}),
  newBlobKey: () => `blob-${Math.random().toString(36).slice(2)}`,
  putBlob: vi.fn(async () => {}),
}));
vi.mock('../lib/thumbnail', () => ({
  generateThumbnail: vi.fn(async () => null),
}));
vi.mock('../welcome/portrait', () => ({
  generateDemoPortrait: vi.fn(async () => null),
}));

import { useTreeStore } from './treeStore';
import { SCHEMA_VERSION, type Tree } from '../types';

const emptyTree = (): Tree => {
  const ts = '2024-01-01T00:00:00.000Z';
  return {
    id: 'tree-test',
    name: 'Test',
    personas: {},
    relationships: {},
    media: {},
    stories: {},
    canvas: { viewport: { x: 0, y: 0, zoom: 1 } },
    schemaVersion: SCHEMA_VERSION,
    createdAt: ts,
    updatedAt: ts,
  };
};

beforeEach(() => {
  // Reset to a fresh empty tree before each test.
  useTreeStore.setState({
    tree: emptyTree(),
    isDemoMode: false,
    selectedPersonaId: null,
    panelPersonaId: null,
    panelEdgeId: null,
    editingEdgeId: null,
    loaded: true,
    past: [],
    future: [],
    treeList: [],
  });
});

describe('history', () => {
  it('starts with empty stacks', () => {
    const s = useTreeStore.getState();
    expect(s.past).toEqual([]);
    expect(s.future).toEqual([]);
  });

  it('addPersona pushes a snapshot and undo restores empty tree', () => {
    const { addPersona, undo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'X' });
    expect(useTreeStore.getState().tree?.personas[id]).toBeDefined();
    expect(useTreeStore.getState().past).toHaveLength(1);

    undo();
    const after = useTreeStore.getState();
    expect(after.tree?.personas[id]).toBeUndefined();
    expect(after.past).toHaveLength(0);
    expect(after.future).toHaveLength(1);
  });

  it('redo re-applies the undone mutation', () => {
    const { addPersona, undo, redo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'X' });
    undo();
    redo();
    const after = useTreeStore.getState();
    expect(after.tree?.personas[id]).toBeDefined();
    expect(after.future).toHaveLength(0);
  });

  it('new mutation clears the future stack', () => {
    const { addPersona, undo } = useTreeStore.getState();
    addPersona({ firstName: 'A' });
    undo();
    expect(useTreeStore.getState().future).toHaveLength(1);
    useTreeStore.getState().addPersona({ firstName: 'B' });
    expect(useTreeStore.getState().future).toHaveLength(0);
  });

  it('undo is a no-op when past is empty', () => {
    const before = useTreeStore.getState().tree;
    useTreeStore.getState().undo();
    expect(useTreeStore.getState().tree).toBe(before);
  });

  it('caps history at 50 entries', () => {
    const { addPersona } = useTreeStore.getState();
    for (let i = 0; i < 60; i += 1) addPersona({ firstName: `P${i}` });
    expect(useTreeStore.getState().past).toHaveLength(50);
  });

  it('replaceTree clears both undo and redo stacks', async () => {
    const { addPersona, undo, replaceTree } = useTreeStore.getState();
    addPersona({ firstName: 'A' });
    undo();
    expect(useTreeStore.getState().past).toHaveLength(0);
    expect(useTreeStore.getState().future).toHaveLength(1);
    await replaceTree(emptyTree());
    const s = useTreeStore.getState();
    expect(s.past).toEqual([]);
    expect(s.future).toEqual([]);
  });

  it('updatePersona is undoable', () => {
    const { addPersona, updatePersona, undo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'Original' });
    updatePersona(id, { firstName: 'Changed' });
    expect(useTreeStore.getState().tree?.personas[id].firstName).toBe('Changed');
    undo();
    expect(useTreeStore.getState().tree?.personas[id].firstName).toBe('Original');
  });

  it('deletePersona is undoable (persona reappears)', () => {
    const { addPersona, deletePersona, undo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'Doomed' });
    deletePersona(id);
    expect(useTreeStore.getState().tree?.personas[id]).toBeUndefined();
    undo();
    expect(useTreeStore.getState().tree?.personas[id]).toBeDefined();
  });

  it('pushHistory is idempotent against the same tree reference', () => {
    const { pushHistory } = useTreeStore.getState();
    pushHistory();
    pushHistory();
    pushHistory();
    expect(useTreeStore.getState().past).toHaveLength(1);
  });

  it('addRelationship is undoable', () => {
    const { addPersona, addRelationship, undo } = useTreeStore.getState();
    const a = addPersona({ firstName: 'A' });
    const b = addPersona({ firstName: 'B' });
    const rid = addRelationship(a, b, 'parent-child');
    expect(useTreeStore.getState().tree?.relationships[rid]).toBeDefined();
    undo();
    expect(useTreeStore.getState().tree?.relationships[rid]).toBeUndefined();
  });

  it('setAvatar is undoable', () => {
    const { addPersona, setAvatar, undo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'P' });
    setAvatar(id, 'asset-xyz');
    expect(useTreeStore.getState().tree?.personas[id].avatarId).toBe('asset-xyz');
    undo();
    expect(useTreeStore.getState().tree?.personas[id].avatarId).toBeUndefined();
  });
});

describe('history coalescing', () => {
  it('merges a rapid burst of field edits into one undo step', () => {
    const { addPersona, updatePersona, undo } = useTreeStore.getState();
    const id = addPersona({ firstName: 'Анна' });
    expect(useTreeStore.getState().past).toHaveLength(1);

    // Simulate typing a surname one keystroke at a time.
    for (const v of ['С', 'См', 'Сми', 'Смит']) updatePersona(id, { lastName: v });
    expect(useTreeStore.getState().tree?.personas[id].lastName).toBe('Смит');
    // The entire typing burst added exactly ONE history entry, not four.
    expect(useTreeStore.getState().past).toHaveLength(2);

    undo();
    // A single undo rewinds the whole edit, not one character.
    expect(useTreeStore.getState().tree?.personas[id].lastName).toBeUndefined();
    expect(useTreeStore.getState().tree?.personas[id].firstName).toBe('Анна');
  });

  it('starts a fresh history burst after a pause beyond the coalesce window', () => {
    vi.useFakeTimers();
    try {
      const { addPersona, updatePersona } = useTreeStore.getState();
      const id = addPersona({ firstName: 'A' });
      updatePersona(id, { bio: 'one' });
      updatePersona(id, { bio: 'one two' }); // same burst
      expect(useTreeStore.getState().past).toHaveLength(2);

      vi.advanceTimersByTime(1000); // exceed COALESCE_MS (600)
      updatePersona(id, { bio: 'one two three' }); // new burst -> new entry
      expect(useTreeStore.getState().past).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('movePersona does not push history (drag snapshots once at drag start)', () => {
    const { addPersona, movePersona } = useTreeStore.getState();
    const id = addPersona({ firstName: 'P' });
    const before = useTreeStore.getState().past.length;
    movePersona(id, { x: 50, y: 50 });
    movePersona(id, { x: 60, y: 70 });
    expect(useTreeStore.getState().past).toHaveLength(before);
    expect(useTreeStore.getState().tree?.personas[id].position).toEqual({ x: 60, y: 70 });
  });
});
