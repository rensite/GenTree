import Dexie, { type Table } from 'dexie';
import type { Tree } from '../types';
import { safeParseTree } from '../types';

type TreeRow = { id: string; tree: Tree };
type MediaRow = { blobKey: string; blob: Blob };

class GenTreeDB extends Dexie {
  trees!: Table<TreeRow, string>;
  media!: Table<MediaRow, string>;

  constructor() {
    super('gentree');
    // v1: single tree under fixed key 'main'.
    this.version(1).stores({
      trees: 'id',
      media: 'blobKey',
    });
    // v2: many trees, keyed by tree.id. Upgrade rewrites the legacy 'main' row
    // under its embedded tree.id so user data is preserved.
    this.version(2)
      .stores({
        trees: 'id',
        media: 'blobKey',
      })
      .upgrade(async (tx) => {
        const tbl = tx.table<TreeRow, string>('trees');
        const legacy = await tbl.get('main');
        if (legacy?.tree?.id && legacy.tree.id !== 'main') {
          await tbl.put({ id: legacy.tree.id, tree: legacy.tree });
          await tbl.delete('main');
        }
      });
  }
}

export const db = new GenTreeDB();

const ACTIVE_KEY = 'gentree:activeTreeId';

export function getActiveTreeId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function setActiveTreeId(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // localStorage unavailable (privacy mode); active id is ephemeral.
  }
}

export async function listTrees(): Promise<Tree[]> {
  const rows = await db.trees.toArray();
  const valid: Tree[] = [];
  for (const r of rows) {
    const tree = safeParseTree(r.tree);
    if (tree) valid.push(tree);
    else console.error('Пропущено повреждённое древо в хранилище:', r.id);
  }
  return valid.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function loadTreeById(id: string): Promise<Tree | null> {
  const row = await db.trees.get(id);
  if (!row) return null;
  const tree = safeParseTree(row.tree);
  if (!tree) {
    console.error('Древо в хранилище повреждено и не может быть загружено:', id);
    return null;
  }
  return tree;
}

export async function saveTree(tree: Tree): Promise<void> {
  await db.trees.put({ id: tree.id, tree });
}

export async function deleteTreeById(id: string): Promise<void> {
  await db.trees.delete(id);
}
