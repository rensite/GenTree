import { db } from './dexie';

export const newBlobKey = (): string =>
  `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export async function putBlob(blobKey: string, blob: Blob): Promise<void> {
  await db.media.put({ blobKey, blob });
}

export async function getBlob(blobKey: string): Promise<Blob | null> {
  const row = await db.media.get(blobKey);
  return row?.blob ?? null;
}

export async function deleteBlob(blobKey: string): Promise<void> {
  await db.media.delete(blobKey);
}

export async function deleteBlobs(blobKeys: string[]): Promise<void> {
  if (blobKeys.length === 0) return;
  await db.media.bulkDelete(blobKeys);
}
