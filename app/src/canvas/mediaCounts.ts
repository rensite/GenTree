import type { MediaAsset } from '../types';

export type MediaCounts = {
  image: number;
  video: number;
  audio: number;
  document: number;
  pdf: number;
};

/**
 * Pure tally of a persona's media by badge category. Computed once per node in
 * the canvas and passed into PersonNode via node data, so a PersonNode never
 * subscribes to the whole media map — only nodes whose own persona changed
 * recompute or re-render.
 */
export function mediaCountsFor(
  mediaIds: string[],
  media: Record<string, MediaAsset>
): MediaCounts {
  const counts: MediaCounts = { image: 0, video: 0, audio: 0, document: 0, pdf: 0 };
  for (const id of mediaIds) {
    const a = media[id];
    if (!a) continue;
    if (a.kind === 'document' && a.mimeType === 'application/pdf') counts.pdf += 1;
    else if (a.kind in counts) counts[a.kind as keyof MediaCounts] += 1;
  }
  return counts;
}
