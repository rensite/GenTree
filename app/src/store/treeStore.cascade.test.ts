import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

// Mirror history.test.ts: stub the persistence + media boundaries so store
// actions run against pure in-memory state. We assert on the media-deletion
// mocks to prove orphan-blob cleanup fires with the right keys.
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
vi.mock('../lib/thumbnail', () => ({ generateThumbnail: vi.fn(async () => null) }));
vi.mock('../welcome/portrait', () => ({ generateDemoPortrait: vi.fn(async () => null) }));

import { useTreeStore } from './treeStore';
import { deleteBlob, deleteBlobs } from '../db/media';
import { SCHEMA_VERSION, type MediaAsset, type Story, type Tree } from '../types';
import { makePersona, makeRel, asMap } from '../test/factories';

const TS = '2024-01-01T00:00:00.000Z';

function media(p: Partial<MediaAsset> & { id: string; personaIds: string[] }): MediaAsset {
  return {
    kind: 'image',
    fileName: `${p.id}.jpg`,
    mimeType: 'image/jpeg',
    sizeBytes: 100,
    blobKey: `${p.id}-blob`,
    createdAt: TS,
    ...p,
  };
}

function story(p: Partial<Story> & { id: string; personaIds: string[] }): Story {
  return { title: 'T', body: 'B', createdAt: TS, updatedAt: TS, ...p };
}

function setTree(tree: Partial<Tree>) {
  const base: Tree = {
    id: 'tree-test',
    name: 'Test',
    personas: {},
    relationships: {},
    media: {},
    stories: {},
    canvas: { viewport: { x: 0, y: 0, zoom: 1 } },
    schemaVersion: SCHEMA_VERSION,
    createdAt: TS,
    updatedAt: TS,
  };
  useTreeStore.setState({
    tree: { ...base, ...tree },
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
}

beforeEach(() => {
  vi.clearAllMocks();
  setTree({});
});

describe('deletePersona cascade', () => {
  it('removes every relationship touching the deleted persona', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A' }),
        makePersona({ id: 'b', firstName: 'B' }),
        makePersona({ id: 'c', firstName: 'C' }),
      ]),
      relationships: asMap([
        makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'b' }),
        makeRel({ id: 'r2', type: 'partner', fromPersonaId: 'b', toPersonaId: 'c' }),
        makeRel({ id: 'r3', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'c' }),
      ]),
    });

    useTreeStore.getState().deletePersona('b');

    const rels = useTreeStore.getState().tree!.relationships;
    expect(Object.keys(rels)).toEqual(['r3']); // r1 (a->b) and r2 (b->c) gone
  });

  it('frees blobs of media owned solely by the deleted persona, incl. thumbnail', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A', mediaIds: ['m1'] }),
      ]),
      media: asMap([
        media({ id: 'm1', personaIds: ['a'], blobKey: 'm1-blob', thumbnailBlobKey: 'm1-thumb' }),
      ]),
    });

    useTreeStore.getState().deletePersona('a');

    expect(useTreeStore.getState().tree!.media.m1).toBeUndefined();
    expect(deleteBlobs as Mock).toHaveBeenCalledTimes(1);
    expect((deleteBlobs as Mock).mock.calls[0][0]).toEqual(['m1-blob', 'm1-thumb']);
  });

  it('keeps shared media but drops the deleted persona from its owners', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A', mediaIds: ['m1'] }),
        makePersona({ id: 'b', firstName: 'B', mediaIds: ['m1'] }),
      ]),
      media: asMap([media({ id: 'm1', personaIds: ['a', 'b'], blobKey: 'm1-blob' })]),
    });

    useTreeStore.getState().deletePersona('a');

    const asset = useTreeStore.getState().tree!.media.m1;
    expect(asset).toBeDefined();
    expect(asset.personaIds).toEqual(['b']);
    expect(deleteBlobs as Mock).not.toHaveBeenCalled();
  });

  it('clears selection and panel when the deleted persona was active', () => {
    setTree({ personas: asMap([makePersona({ id: 'a', firstName: 'A' })]) });
    useTreeStore.setState({ selectedPersonaId: 'a', panelPersonaId: 'a' });

    useTreeStore.getState().deletePersona('a');

    const s = useTreeStore.getState();
    expect(s.selectedPersonaId).toBeNull();
    expect(s.panelPersonaId).toBeNull();
  });
});

describe('removeMediaAsset cascade', () => {
  it('unsets it as avatar, strips it from every owner, and deletes its blobs', async () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A', mediaIds: ['m1'], avatarId: 'm1' }),
        makePersona({ id: 'b', firstName: 'B', mediaIds: ['m1'] }),
      ]),
      media: asMap([
        media({ id: 'm1', personaIds: ['a', 'b'], blobKey: 'm1-blob', thumbnailBlobKey: 'm1-thumb' }),
      ]),
    });

    await useTreeStore.getState().removeMediaAsset('m1');

    const t = useTreeStore.getState().tree!;
    expect(t.media.m1).toBeUndefined();
    expect(t.personas.a.mediaIds).toEqual([]);
    expect(t.personas.a.avatarId).toBeUndefined();
    expect(t.personas.b.mediaIds).toEqual([]);
    expect(deleteBlob as Mock).toHaveBeenCalledWith('m1-blob');
    expect(deleteBlob as Mock).toHaveBeenCalledWith('m1-thumb');
  });
});

describe('addMediaAsset auto-avatar', () => {
  it('makes the first image the avatar but leaves an existing avatar alone', async () => {
    setTree({ personas: asMap([makePersona({ id: 'a', firstName: 'A' })]) });
    const { addMediaAsset } = useTreeStore.getState();

    const first = await addMediaAsset('a', new File(['x'], 'one.jpg', { type: 'image/jpeg' }));
    expect(useTreeStore.getState().tree!.personas.a.avatarId).toBe(first);

    await addMediaAsset('a', new File(['y'], 'two.jpg', { type: 'image/jpeg' }));
    expect(useTreeStore.getState().tree!.personas.a.avatarId).toBe(first); // unchanged
  });

  it('does not auto-avatar a non-visual document', async () => {
    setTree({ personas: asMap([makePersona({ id: 'a', firstName: 'A' })]) });
    await useTreeStore
      .getState()
      .addMediaAsset('a', new File(['%PDF'], 'doc.pdf', { type: 'application/pdf' }));
    expect(useTreeStore.getState().tree!.personas.a.avatarId).toBeUndefined();
  });
});

describe('story <-> persona reconciliation', () => {
  it('setStoryPersonas syncs both added and removed personas', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A', storyIds: ['s1'] }),
        makePersona({ id: 'b', firstName: 'B' }),
        makePersona({ id: 'c', firstName: 'C' }),
      ]),
      stories: asMap([story({ id: 's1', personaIds: ['a'] })]),
    });

    // Drop 'a', add 'b' and 'c'.
    useTreeStore.getState().setStoryPersonas('s1', ['b', 'c']);

    const t = useTreeStore.getState().tree!;
    expect(t.stories.s1.personaIds).toEqual(['b', 'c']);
    expect(t.personas.a.storyIds).toEqual([]);
    expect(t.personas.b.storyIds).toEqual(['s1']);
    expect(t.personas.c.storyIds).toEqual(['s1']);
  });

  it('deleteStory removes the story id from each linked persona', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A', storyIds: ['s1'] }),
        makePersona({ id: 'b', firstName: 'B', storyIds: ['s1'] }),
      ]),
      stories: asMap([story({ id: 's1', personaIds: ['a', 'b'] })]),
    });

    useTreeStore.getState().deleteStory('s1');

    const t = useTreeStore.getState().tree!;
    expect(t.stories.s1).toBeUndefined();
    expect(t.personas.a.storyIds).toEqual([]);
    expect(t.personas.b.storyIds).toEqual([]);
  });

  it('addStory links the new story into each persona', () => {
    setTree({
      personas: asMap([
        makePersona({ id: 'a', firstName: 'A' }),
        makePersona({ id: 'b', firstName: 'B' }),
      ]),
    });

    const sid = useTreeStore.getState().addStory(['a', 'b'], 'Title', 'Body');

    const t = useTreeStore.getState().tree!;
    expect(t.personas.a.storyIds).toContain(sid);
    expect(t.personas.b.storyIds).toContain(sid);
  });
});
