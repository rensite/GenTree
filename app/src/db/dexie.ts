import Dexie, { type Table } from 'dexie';
import type { Tree } from '../types';

type TreeRow = { id: string; tree: Tree };
type MediaRow = { blobKey: string; blob: Blob };

class GenTreeDB extends Dexie {
  trees!: Table<TreeRow, string>;
  media!: Table<MediaRow, string>;

  constructor() {
    super('gentree');
    this.version(1).stores({
      trees: 'id',
      media: 'blobKey',
    });
  }
}

export const db = new GenTreeDB();

const TREE_ID = 'main';

export async function loadTree(): Promise<Tree | null> {
  const row = await db.trees.get(TREE_ID);
  return row?.tree ?? null;
}

export async function saveTree(tree: Tree): Promise<void> {
  await db.trees.put({ id: TREE_ID, tree });
}

export async function clearTree(): Promise<void> {
  await db.trees.delete(TREE_ID);
}
