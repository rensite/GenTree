import JSZip from 'jszip';
import { getBlob, putBlob } from '../db/media';
import type { Tree } from '../types';
import { SCHEMA_VERSION } from '../types';

const TREE_FILENAME = 'tree.json';

const extOf = (mime: string, fallback = 'bin'): string => {
  if (!mime) return fallback;
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'audio/wav': 'wav',
    'audio/mpeg': 'mp3',
    'audio/ogg': 'ogg',
    'application/pdf': 'pdf',
  };
  return map[mime] ?? mime.split('/')[1] ?? fallback;
};

export async function exportGentree(tree: Tree): Promise<Blob> {
  const zip = new JSZip();
  zip.file(TREE_FILENAME, JSON.stringify(tree, null, 2));

  const mediaFolder = zip.folder('media');
  const thumbFolder = mediaFolder?.folder('thumbnails');
  if (mediaFolder) {
    for (const asset of Object.values(tree.media)) {
      const blob = await getBlob(asset.blobKey);
      if (blob) {
        mediaFolder.file(`${asset.id}.${extOf(asset.mimeType)}`, blob);
      }
      if (asset.thumbnailBlobKey && thumbFolder) {
        const tBlob = await getBlob(asset.thumbnailBlobKey);
        if (tBlob) thumbFolder.file(`${asset.id}.webp`, tBlob);
      }
    }
  }

  return zip.generateAsync({ type: 'blob' });
}

export async function importGentree(file: File | Blob): Promise<Tree> {
  const zip = await JSZip.loadAsync(file);
  const treeFile = zip.file(TREE_FILENAME);
  if (!treeFile) throw new Error('tree.json не найден в архиве');
  const json = await treeFile.async('string');
  const tree = JSON.parse(json) as Tree;
  if (tree.schemaVersion && tree.schemaVersion > SCHEMA_VERSION) {
    throw new Error(`Версия схемы ${tree.schemaVersion} новее поддерживаемой (${SCHEMA_VERSION})`);
  }

  for (const asset of Object.values(tree.media)) {
    const mediaFile = zip.file(new RegExp(`^media/${asset.id}\\.[^/]+$`))[0];
    if (mediaFile) {
      const blob = await mediaFile.async('blob');
      await putBlob(asset.blobKey, blob.slice(0, blob.size, asset.mimeType));
    }
    if (asset.thumbnailBlobKey) {
      const thumb = zip.file(`media/thumbnails/${asset.id}.webp`);
      if (thumb) {
        const tBlob = await thumb.async('blob');
        await putBlob(asset.thumbnailBlobKey, tBlob.slice(0, tBlob.size, 'image/webp'));
      }
    }
  }

  return tree;
}
