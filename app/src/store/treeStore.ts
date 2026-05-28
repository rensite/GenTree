import { create } from 'zustand';
import type { MediaAsset, Persona, Relationship, RelationshipType, Story, Tree } from '../types';
import { SCHEMA_VERSION } from '../types';
import { clearTree, loadTree, saveTree } from '../db/dexie';
import { autoLayout } from '../canvas/layout';
import { deleteBlob, deleteBlobs, newBlobKey, putBlob } from '../db/media';
import { generateThumbnail } from '../lib/thumbnail';
import { makeDemoTree } from '../welcome/demoTree';
import { generateDemoPortrait } from '../welcome/portrait';

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export type Filters = {
  tag: string | null;
  livingOnly: boolean;
  withMediaOnly: boolean;
};

type State = {
  tree: Tree | null;
  isDemoMode: boolean;
  selectedPersonaId: string | null;
  panelPersonaId: string | null;
  panelEdgeId: string | null;
  editingEdgeId: string | null;
  loaded: boolean;
  searchOpen: boolean;
  filters: Filters;
  fitViewSignal: number;
  focusPersonaSignal: number;
  focusPersonaId: string | null;
  /** Past tree snapshots, oldest first. Bounded by HISTORY_LIMIT. */
  past: Tree[];
  /** Tree snapshots to redo, most recent undone first. Cleared on any new mutation. */
  future: Tree[];
};

const HISTORY_LIMIT = 50;

type Actions = {
  init: () => Promise<void>;
  startFresh: () => Promise<void>;
  resetToDemo: () => Promise<void>;

  setSelected: (id: string | null) => void;
  openPanel: (id: string | null) => void;
  openEdgePanel: (id: string | null) => void;
  setEditingEdge: (id: string | null) => void;

  addPersona: (p?: Partial<Persona>) => string;
  updatePersona: (id: string, patch: Partial<Persona>) => void;
  deletePersona: (id: string) => void;
  movePersona: (id: string, position: { x: number; y: number }) => void;

  addRelationship: (
    from: string,
    to: string,
    type: RelationshipType,
    extra?: Partial<Relationship>
  ) => string;
  deleteRelationship: (id: string) => void;

  addMediaAsset: (
    personaId: string,
    file: File,
    extra?: Partial<MediaAsset>
  ) => Promise<string>;
  removeMediaAsset: (assetId: string) => Promise<void>;
  setAvatar: (personaId: string, assetId: string | null) => void;

  addStory: (
    personaIds: string[],
    title: string,
    body: string,
    extra?: Partial<Story>
  ) => string;
  updateStory: (id: string, patch: Partial<Story>) => void;
  deleteStory: (id: string) => void;
  setStoryPersonas: (id: string, personaIds: string[]) => void;

  updateRelationship: (id: string, patch: Partial<Relationship>) => void;

  runAutoLayout: () => void;
  replaceTree: (tree: Tree) => Promise<void>;

  /** Snapshot the current tree into history. Call BEFORE the mutation. */
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  setSearchOpen: (open: boolean) => void;
  setFilters: (patch: Partial<Filters>) => void;
  focusPersona: (id: string) => void;

  setViewport: (v: { x: number; y: number; zoom: number }) => void;

  exportJson: () => string;
};

let saveTimer: ReturnType<typeof setTimeout> | null = null;
const scheduleSave = (get: () => State & Actions) => {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const s = get();
    if (s.tree && !s.isDemoMode) {
      void saveTree(s.tree);
    }
  }, 400);
};

const newTree = (): Tree => {
  const ts = new Date().toISOString();
  return {
    id: uid('tree'),
    name: 'Моё древо',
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

const touch = (tree: Tree): Tree => ({ ...tree, updatedAt: new Date().toISOString() });

/**
 * Snapshot the current tree into history. Idempotent: if the previous most
 * recent past entry is already this same tree reference, do nothing — this
 * keeps drag operations from filling the stack on every mouse-move tick.
 */
function snapshotHistory(get: () => State & Actions, set: (s: Partial<State>) => void) {
  const s = get();
  if (!s.tree) return;
  if (s.past[s.past.length - 1] === s.tree) return;
  const next = [...s.past, s.tree];
  if (next.length > HISTORY_LIMIT) next.splice(0, next.length - HISTORY_LIMIT);
  set({ past: next, future: [] });
}

function computeNewPersonaPosition(
  personas: Persona[]
): { x: number; y: number } {
  if (personas.length === 0) return { x: 0, y: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of personas) {
    if (p.position.x < minX) minX = p.position.x;
    if (p.position.x > maxX) maxX = p.position.x;
    if (p.position.y > maxY) maxY = p.position.y;
  }
  const centerX = (minX + maxX) / 2;
  // Place below the lowest node with some horizontal jitter so consecutive
  // adds don't stack on the exact same spot.
  const jitter = (Math.random() - 0.5) * 200;
  return { x: Math.round(centerX + jitter), y: Math.round(maxY + 200) };
}

async function seedDemoPortraits(
  get: () => State & Actions
): Promise<void> {
  const initial = get();
  if (!initial.tree) return;
  const personas = Object.values(initial.tree.personas);
  for (const p of personas) {
    if (p.avatarId) continue;
    try {
      const blob = await generateDemoPortrait(p);
      if (!blob) continue;
      const file = new File([blob], `${p.id}.jpg`, { type: 'image/jpeg' });
      await get().addMediaAsset(p.id, file);
    } catch (err) {
      console.warn('portrait seed failed for', p.id, err);
    }
  }
}

export const useTreeStore = create<State & Actions>()((set, get) => ({
  tree: null,
  isDemoMode: false,
  selectedPersonaId: null,
  panelPersonaId: null,
  panelEdgeId: null,
  editingEdgeId: null,
  loaded: false,
  searchOpen: false,
  filters: { tag: null, livingOnly: false, withMediaOnly: false },
  fitViewSignal: 0,
  focusPersonaSignal: 0,
  focusPersonaId: null,
  past: [],
  future: [],

  init: async () => {
    const stored = await loadTree();
    if (stored) {
      set({ tree: stored, isDemoMode: false, loaded: true });
    } else {
      set({ tree: makeDemoTree(), isDemoMode: true, loaded: true });
    }
  },

  startFresh: async () => {
    await clearTree();
    const t = newTree();
    set({
      tree: t,
      isDemoMode: false,
      selectedPersonaId: null,
      panelPersonaId: null,
      panelEdgeId: null,
      past: [],
      future: [],
    });
    await saveTree(t);
  },

  resetToDemo: async () => {
    await clearTree();
    set({
      tree: makeDemoTree(),
      isDemoMode: true,
      selectedPersonaId: null,
      panelPersonaId: null,
      panelEdgeId: null,
      past: [],
      future: [],
    });
    await seedDemoPortraits(get);
    // Restore demo flag (addMediaAsset toggles it off).
    set({ isDemoMode: true });
  },

  setSelected: (id) => set({ selectedPersonaId: id }),
  openPanel: (id) =>
    set({ panelPersonaId: id, panelEdgeId: id ? null : get().panelEdgeId }),
  openEdgePanel: (id) =>
    set({ panelEdgeId: id, panelPersonaId: id ? null : get().panelPersonaId }),
  setEditingEdge: (id) => set({ editingEdgeId: id }),

  addPersona: (p) => {
    snapshotHistory(get, set);
    const id = uid('p');
    const ts = new Date().toISOString();
    const existingTree = get().tree;
    const position =
      p?.position ??
      computeNewPersonaPosition(existingTree ? Object.values(existingTree.personas) : []);
    const persona: Persona = {
      id,
      firstName: p?.firstName ?? 'Новый',
      lastName: p?.lastName,
      gender: p?.gender ?? 'unknown',
      mediaIds: [],
      storyIds: [],
      position,
      tags: p?.tags,
      bio: p?.bio,
      birthDate: p?.birthDate,
      deathDate: p?.deathDate,
      birthPlace: p?.birthPlace,
      deathPlace: p?.deathPlace,
      createdAt: ts,
      updatedAt: ts,
    };
    set((s) => {
      if (!s.tree) return s;
      return {
        tree: touch({
          ...s.tree,
          personas: { ...s.tree.personas, [id]: persona },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
    return id;
  },

  updatePersona: (id, patch) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree || !s.tree.personas[id]) return s;
      const updated: Persona = {
        ...s.tree.personas[id],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return {
        tree: touch({
          ...s.tree,
          personas: { ...s.tree.personas, [id]: updated },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  deletePersona: (id) => {
    snapshotHistory(get, set);
    const orphanBlobs: string[] = [];
    set((s) => {
      if (!s.tree) return s;
      const persona = s.tree.personas[id];
      const { [id]: _gone, ...rest } = s.tree.personas;
      const filteredRels: Record<string, Relationship> = {};
      for (const [rid, r] of Object.entries(s.tree.relationships)) {
        if (r.fromPersonaId !== id && r.toPersonaId !== id) filteredRels[rid] = r;
      }
      const media = { ...s.tree.media };
      if (persona) {
        for (const mid of persona.mediaIds) {
          const asset = media[mid];
          if (!asset) continue;
          const remaining = asset.personaIds.filter((pid) => pid !== id);
          if (remaining.length === 0) {
            orphanBlobs.push(asset.blobKey);
            if (asset.thumbnailBlobKey) orphanBlobs.push(asset.thumbnailBlobKey);
            delete media[mid];
          } else {
            media[mid] = { ...asset, personaIds: remaining };
          }
        }
      }
      return {
        tree: touch({
          ...s.tree,
          personas: rest,
          relationships: filteredRels,
          media,
        }),
        isDemoMode: false,
        selectedPersonaId: s.selectedPersonaId === id ? null : s.selectedPersonaId,
        panelPersonaId: s.panelPersonaId === id ? null : s.panelPersonaId,
      };
    });
    if (orphanBlobs.length) void deleteBlobs(orphanBlobs);
    scheduleSave(get);
  },

  movePersona: (id, position) => {
    set((s) => {
      if (!s.tree || !s.tree.personas[id]) return s;
      const updated: Persona = { ...s.tree.personas[id], position };
      return {
        tree: { ...s.tree, personas: { ...s.tree.personas, [id]: updated } },
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  addRelationship: (from, to, type, extra) => {
    snapshotHistory(get, set);
    const id = uid('r');
    const ts = new Date().toISOString();
    const rel: Relationship = {
      id,
      type,
      fromPersonaId: from,
      toPersonaId: to,
      createdAt: ts,
      updatedAt: ts,
      ...extra,
    };
    set((s) => {
      if (!s.tree) return s;
      return {
        tree: touch({
          ...s.tree,
          relationships: { ...s.tree.relationships, [id]: rel },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
    return id;
  },

  deleteRelationship: (id) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree) return s;
      const { [id]: _gone, ...rest } = s.tree.relationships;
      return { tree: touch({ ...s.tree, relationships: rest }), isDemoMode: false };
    });
    scheduleSave(get);
  },

  addMediaAsset: async (personaId, file, extra) => {
    const blobKey = newBlobKey();
    await putBlob(blobKey, file);
    const id = uid('m');
    const ts = new Date().toISOString();
    const kind: MediaAsset['kind'] = file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
          ? 'audio'
          : 'document';

    let thumbnailBlobKey: string | undefined;
    if (kind === 'image' || kind === 'video') {
      try {
        const thumb = await generateThumbnail(file);
        if (thumb) {
          thumbnailBlobKey = newBlobKey();
          await putBlob(thumbnailBlobKey, thumb);
        }
      } catch (err) {
        console.warn('thumbnail generation failed', err);
      }
    }

    const asset: MediaAsset = {
      id,
      kind,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      blobKey,
      thumbnailBlobKey,
      personaIds: [personaId],
      createdAt: ts,
      ...extra,
    };
    const canBeAvatar = kind === 'image' || kind === 'video';
    set((s) => {
      if (!s.tree || !s.tree.personas[personaId]) return s;
      const persona = s.tree.personas[personaId];
      const shouldAutoAvatar = canBeAvatar && !persona.avatarId;
      return {
        tree: touch({
          ...s.tree,
          media: { ...s.tree.media, [id]: asset },
          personas: {
            ...s.tree.personas,
            [personaId]: {
              ...persona,
              mediaIds: [...persona.mediaIds, id],
              avatarId: shouldAutoAvatar ? id : persona.avatarId,
              updatedAt: ts,
            },
          },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
    return id;
  },

  removeMediaAsset: async (assetId) => {
    const blobsToDelete: string[] = [];
    set((s) => {
      if (!s.tree) return s;
      const asset = s.tree.media[assetId];
      if (!asset) return s;
      blobsToDelete.push(asset.blobKey);
      if (asset.thumbnailBlobKey) blobsToDelete.push(asset.thumbnailBlobKey);
      const { [assetId]: _gone, ...restMedia } = s.tree.media;
      const personas = { ...s.tree.personas };
      for (const pid of asset.personaIds) {
        const p = personas[pid];
        if (!p) continue;
        personas[pid] = {
          ...p,
          mediaIds: p.mediaIds.filter((mid) => mid !== assetId),
          avatarId: p.avatarId === assetId ? undefined : p.avatarId,
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        tree: touch({ ...s.tree, media: restMedia, personas }),
        isDemoMode: false,
      };
    });
    if (blobsToDelete.length) {
      await Promise.all(blobsToDelete.map((k) => deleteBlob(k)));
    }
    scheduleSave(get);
  },

  setAvatar: (personaId, assetId) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree || !s.tree.personas[personaId]) return s;
      const p = s.tree.personas[personaId];
      return {
        tree: touch({
          ...s.tree,
          personas: {
            ...s.tree.personas,
            [personaId]: {
              ...p,
              avatarId: assetId ?? undefined,
              updatedAt: new Date().toISOString(),
            },
          },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  addStory: (personaIds, title, body, extra) => {
    snapshotHistory(get, set);
    const id = uid('s');
    const ts = new Date().toISOString();
    const story: Story = {
      id,
      title,
      body,
      personaIds,
      createdAt: ts,
      updatedAt: ts,
      ...extra,
    };
    set((s) => {
      if (!s.tree) return s;
      const personas = { ...s.tree.personas };
      for (const pid of personaIds) {
        const p = personas[pid];
        if (!p) continue;
        personas[pid] = {
          ...p,
          storyIds: p.storyIds.includes(id) ? p.storyIds : [...p.storyIds, id],
        };
      }
      return {
        tree: touch({ ...s.tree, stories: { ...s.tree.stories, [id]: story }, personas }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
    return id;
  },

  updateStory: (id, patch) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree || !s.tree.stories[id]) return s;
      const updated: Story = {
        ...s.tree.stories[id],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return {
        tree: touch({ ...s.tree, stories: { ...s.tree.stories, [id]: updated } }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  deleteStory: (id) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree) return s;
      const story = s.tree.stories[id];
      const { [id]: _gone, ...restStories } = s.tree.stories;
      const personas = { ...s.tree.personas };
      if (story) {
        for (const pid of story.personaIds) {
          const p = personas[pid];
          if (!p) continue;
          personas[pid] = { ...p, storyIds: p.storyIds.filter((sid) => sid !== id) };
        }
      }
      return {
        tree: touch({ ...s.tree, stories: restStories, personas }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  setStoryPersonas: (id, personaIds) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree || !s.tree.stories[id]) return s;
      const prev = s.tree.stories[id];
      const removed = prev.personaIds.filter((pid) => !personaIds.includes(pid));
      const added = personaIds.filter((pid) => !prev.personaIds.includes(pid));
      const personas = { ...s.tree.personas };
      for (const pid of removed) {
        const p = personas[pid];
        if (!p) continue;
        personas[pid] = { ...p, storyIds: p.storyIds.filter((sid) => sid !== id) };
      }
      for (const pid of added) {
        const p = personas[pid];
        if (!p) continue;
        personas[pid] = {
          ...p,
          storyIds: p.storyIds.includes(id) ? p.storyIds : [...p.storyIds, id],
        };
      }
      const updated: Story = {
        ...prev,
        personaIds,
        updatedAt: new Date().toISOString(),
      };
      return {
        tree: touch({
          ...s.tree,
          stories: { ...s.tree.stories, [id]: updated },
          personas,
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  updateRelationship: (id, patch) => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree || !s.tree.relationships[id]) return s;
      const updated: Relationship = {
        ...s.tree.relationships[id],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return {
        tree: touch({
          ...s.tree,
          relationships: { ...s.tree.relationships, [id]: updated },
        }),
        isDemoMode: false,
      };
    });
    scheduleSave(get);
  },

  runAutoLayout: () => {
    snapshotHistory(get, set);
    set((s) => {
      if (!s.tree) return s;
      const positions = autoLayout(s.tree.personas, s.tree.relationships);
      const personas = { ...s.tree.personas };
      for (const [id, pos] of Object.entries(positions)) {
        if (personas[id]) personas[id] = { ...personas[id], position: pos };
      }
      return {
        tree: touch({ ...s.tree, personas }),
        isDemoMode: false,
        fitViewSignal: s.fitViewSignal + 1,
      };
    });
    scheduleSave(get);
  },

  replaceTree: async (tree) => {
    set({
      tree,
      isDemoMode: false,
      selectedPersonaId: null,
      panelPersonaId: null,
      panelEdgeId: null,
      past: [],
      future: [],
    });
    await saveTree(tree);
  },

  pushHistory: () => snapshotHistory(get, set),

  undo: () => {
    const s = get();
    if (s.past.length === 0 || !s.tree) return;
    const prev = s.past[s.past.length - 1];
    set({
      past: s.past.slice(0, -1),
      future: [...s.future, s.tree],
      tree: prev,
      isDemoMode: false,
    });
    scheduleSave(get);
  },

  redo: () => {
    const s = get();
    if (s.future.length === 0 || !s.tree) return;
    const next = s.future[s.future.length - 1];
    set({
      future: s.future.slice(0, -1),
      past: [...s.past, s.tree],
      tree: next,
      isDemoMode: false,
    });
    scheduleSave(get);
  },

  setSearchOpen: (open) => set({ searchOpen: open }),
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  focusPersona: (id) =>
    set((s) => ({
      focusPersonaId: id,
      focusPersonaSignal: s.focusPersonaSignal + 1,
    })),

  setViewport: (v) => {
    set((s) => {
      if (!s.tree) return s;
      return { tree: { ...s.tree, canvas: { ...s.tree.canvas, viewport: v } } };
    });
    scheduleSave(get);
  },

  exportJson: () => {
    const t = get().tree;
    return t ? JSON.stringify(t, null, 2) : '';
  },
}));
