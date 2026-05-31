import { afterEach, describe, expect, it, vi } from 'vitest';
import JSZip from 'jszip';

// In-memory blob store standing in for IndexedDB, so the round-trip actually
// moves bytes through export -> archive -> import.
const blobStore = new Map<string, Blob>();
vi.mock('../db/media', () => ({
  getBlob: vi.fn(async (k: string) => blobStore.get(k) ?? null),
  putBlob: vi.fn(async (k: string, b: Blob) => {
    blobStore.set(k, b);
  }),
}));

import { exportGentree, importGentree } from './gentree';
import { SCHEMA_VERSION, type MediaAsset, type Tree } from '../types';

const TS = '2024-01-01T00:00:00.000Z';

function makeTree(media: Record<string, MediaAsset> = {}): Tree {
  return {
    id: 'tree-1',
    name: 'Round Trip',
    personas: {
      a: {
        id: 'a',
        firstName: 'Анна',
        lastName: 'Иванова',
        gender: 'female',
        birthDate: { year: 1900, approximate: true, qualifier: 'about' },
        mediaIds: Object.keys(media),
        storyIds: [],
        position: { x: 10, y: 20 },
        createdAt: TS,
        updatedAt: TS,
      },
    },
    relationships: {},
    media,
    stories: {},
    canvas: { viewport: { x: 0, y: 0, zoom: 1 } },
    schemaVersion: SCHEMA_VERSION,
    createdAt: TS,
    updatedAt: TS,
  };
}

// importGentree calls JSZip.loadAsync(file); in Node we hand it the raw bytes
// (a Uint8Array) to avoid relying on FileReader for Blob reads.
async function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

afterEach(() => {
  blobStore.clear();
  vi.clearAllMocks();
});

describe('gentree export/import round-trip', () => {
  it('preserves the full tree metadata, including partial dates', async () => {
    const tree = makeTree();
    const archive = await exportGentree(tree);
    const imported = await importGentree((await bytesOf(archive)) as unknown as Blob);
    expect(imported).toEqual(tree);
    expect(imported.personas.a.birthDate).toEqual({
      year: 1900,
      approximate: true,
      qualifier: 'about',
    });
  });

  it('carries media blobs (and thumbnails) through the archive', async () => {
    const asset: MediaAsset = {
      id: 'm1',
      kind: 'image',
      fileName: 'photo.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 5,
      blobKey: 'blob-m1',
      thumbnailBlobKey: 'thumb-m1',
      personaIds: ['a'],
      createdAt: TS,
    };
    // Seed as Uint8Array: JSZip reads typed arrays natively in Node, whereas
    // reading a Blob needs the browser-only FileReader. The imported side still
    // reconstructs real Blobs, which the assertions below exercise.
    blobStore.set('blob-m1', new TextEncoder().encode('photo') as unknown as Blob);
    blobStore.set('thumb-m1', new TextEncoder().encode('thumb') as unknown as Blob);

    const archive = await exportGentree(makeTree({ m1: asset }));
    blobStore.delete('blob-m1');
    blobStore.delete('thumb-m1');

    await importGentree((await bytesOf(archive)) as unknown as Blob);

    const restored = blobStore.get('blob-m1');
    expect(restored).toBeDefined();
    expect(await restored!.text()).toBe('photo');
    expect(restored!.type).toBe('image/jpeg');
    const thumb = blobStore.get('thumb-m1');
    expect(thumb).toBeDefined();
    expect(thumb!.type).toBe('image/webp');
  });
});

describe('gentree import validation', () => {
  it('rejects an archive with no tree.json', async () => {
    const zip = new JSZip();
    zip.file('not-tree.json', '{}');
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await expect(importGentree(bytes as unknown as Blob)).rejects.toThrow(/tree\.json/);
  });

  it('rejects a tree from a newer schema version', async () => {
    const zip = new JSZip();
    zip.file('tree.json', JSON.stringify({ ...makeTree(), schemaVersion: SCHEMA_VERSION + 1 }));
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await expect(importGentree(bytes as unknown as Blob)).rejects.toThrow(/схем/i);
  });

  it('rejects a structurally invalid tree instead of corrupting state', async () => {
    const zip = new JSZip();
    // personas is the wrong type and required fields are missing.
    zip.file('tree.json', JSON.stringify({ id: 'x', name: 'Bad', personas: 'nope' }));
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await expect(importGentree(bytes as unknown as Blob)).rejects.toThrow(/структура древа/i);
  });

  it('rejects an archive whose tree.json is not valid JSON', async () => {
    const zip = new JSZip();
    zip.file('tree.json', '{ not json');
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await expect(importGentree(bytes as unknown as Blob)).rejects.toThrow(/JSON/);
  });
});
