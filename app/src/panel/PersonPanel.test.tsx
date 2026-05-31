// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock the persistence/media boundary so the store runs against in-memory state.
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
  getBlob: vi.fn(async () => null),
  newBlobKey: () => `blob-${Math.random().toString(36).slice(2)}`,
  putBlob: vi.fn(async () => {}),
}));
vi.mock('../lib/thumbnail', () => ({ generateThumbnail: vi.fn(async () => null) }));
vi.mock('../welcome/portrait', () => ({ generateDemoPortrait: vi.fn(async () => null) }));

import { PersonPanel } from './PersonPanel';
import { useTreeStore } from '../store/treeStore';
import { SCHEMA_VERSION, type Tree } from '../types';
import { makePersona, asMap } from '../test/factories';

const seed = (): Tree => ({
  id: 'tree-test',
  name: 'Test',
  personas: asMap([makePersona({ id: 'p1', firstName: 'Иван', lastName: 'Петров' })]),
  relationships: {},
  media: {},
  stories: {},
  canvas: { viewport: { x: 0, y: 0, zoom: 1 } },
  schemaVersion: SCHEMA_VERSION,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
});

beforeEach(() => {
  useTreeStore.setState({
    tree: seed(),
    isDemoMode: false,
    selectedPersonaId: null,
    panelPersonaId: 'p1',
    panelEdgeId: null,
    editingEdgeId: null,
    loaded: true,
    past: [],
    future: [],
    treeList: [],
  });
});
afterEach(cleanup);

describe('PersonPanel', () => {
  it('renders the open persona profile', () => {
    render(<PersonPanel />);
    expect(screen.getByDisplayValue('Иван')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Петров')).toBeInTheDocument();
  });

  it('writes name edits back to the store', async () => {
    const user = userEvent.setup();
    render(<PersonPanel />);

    const nameInput = screen.getByLabelText('Имя');
    await user.type(nameInput, 'ушка'); // Иван -> Иванушка
    expect(useTreeStore.getState().tree?.personas.p1.firstName).toBe('Иванушка');
  });

  it('renders birth/death as PartialDateInput, not a native date picker', () => {
    useTreeStore.setState((s) => ({
      tree: {
        ...s.tree!,
        personas: asMap([
          makePersona({ id: 'p1', firstName: 'Иван', birthDate: { year: 1850, qualifier: 'about' } }),
        ]),
      },
    }));
    render(<PersonPanel />);
    // The qualifier control exists and reflects the stored "about" date.
    const qualifiers = screen.getAllByLabelText('Точность даты');
    expect((qualifiers[0] as HTMLSelectElement).value).toBe('about');
    expect(screen.getByText('ок. 1850')).toBeInTheDocument();
  });
});
