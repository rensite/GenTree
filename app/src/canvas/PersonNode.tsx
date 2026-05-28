import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { memo, useMemo } from 'react';
import { formatYears, initials } from '../lib/date';
import { useMediaBlob } from '../lib/useMediaBlob';
import { useTreeStore } from '../store/treeStore';
import type { MediaAsset, Persona } from '../types';

export type PersonRfNode = Node<{ persona: Persona }, 'person'>;

function PersonNodeImpl({ data, selected }: NodeProps<PersonRfNode>) {
  const p = data.persona;
  const place = p.birthPlace ?? '';
  const tags = p.tags ?? [];
  const avatarAsset = useTreeStore((s) =>
    p.avatarId && s.tree ? s.tree.media[p.avatarId] : undefined
  );
  const avatarUrl = useMediaBlob(
    avatarAsset?.thumbnailBlobKey ?? avatarAsset?.blobKey
  );
  const mediaMap = useTreeStore((s) => s.tree?.media);
  const mediaCounts = useMemo(() => {
    const counts = { image: 0, video: 0, audio: 0, document: 0, pdf: 0 };
    if (!mediaMap) return counts;
    for (const id of p.mediaIds) {
      const a: MediaAsset | undefined = mediaMap[id];
      if (!a) continue;
      if (a.kind === 'document' && a.mimeType === 'application/pdf') counts.pdf += 1;
      else if (a.kind in counts) counts[a.kind as keyof typeof counts] += 1;
    }
    return counts;
  }, [mediaMap, p.mediaIds]);
  const storyCount = p.storyIds.length;

  return (
    <div
      className={`bg-white border rounded-node w-[220px] shadow-soft transition overflow-hidden ${
        selected ? 'border-accent ring-2 ring-accent-soft' : 'border-line'
      }`}
    >
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="source" position={Position.Bottom} id="bottom" />
      <Handle type="target" position={Position.Left} id="left" />
      <Handle type="source" position={Position.Right} id="right" />

      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`${p.firstName} ${p.lastName ?? ''}`}
            className="w-12 h-12 rounded-full object-cover shrink-0"
          />
        ) : (
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-[17px] font-bold text-ink shrink-0"
            style={{ background: 'linear-gradient(135deg,#dbeafe,#fde68a)' }}
          >
            {initials(p.firstName, p.lastName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-sm leading-tight truncate">
            {p.firstName} {p.lastName ?? ''}
          </div>
          <div className="text-muted text-xs mt-0.5">{formatYears(p)}</div>
          {place && <div className="text-muted text-xs truncate">{place}</div>}
        </div>
        <MediaBadges counts={mediaCounts} storyCount={storyCount} />
      </div>

      {tags.length > 0 && (
        <div className="flex gap-1.5 px-3 pb-2.5 flex-wrap">
          {tags.map((t: string) => (
            <span key={t} className="text-[10px] bg-tagBg text-tagInk px-1.5 py-0.5 rounded">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export const PersonNode = memo(PersonNodeImpl);

function MediaBadges({
  counts,
  storyCount,
}: {
  counts: { image: number; video: number; audio: number; document: number; pdf: number };
  storyCount: number;
}) {
  const items: Array<{ icon: string; n: number; title: string }> = [];
  if (counts.image) items.push({ icon: '📷', n: counts.image, title: 'фотографии' });
  if (counts.video) items.push({ icon: '🎬', n: counts.video, title: 'видео' });
  if (counts.audio) items.push({ icon: '🎙', n: counts.audio, title: 'аудио' });
  if (counts.pdf) items.push({ icon: '📕', n: counts.pdf, title: 'PDF' });
  if (counts.document) items.push({ icon: '📄', n: counts.document, title: 'документы' });
  if (storyCount) items.push({ icon: '📖', n: storyCount, title: 'истории' });
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-0.5 shrink-0 self-start">
      {items.map((it) => (
        <span
          key={it.title}
          title={`${it.title}: ${it.n}`}
          className="text-[10px] leading-none bg-bg border border-line rounded px-1 py-0.5 flex items-center gap-0.5 text-muted"
        >
          <span>{it.icon}</span>
          <span className="font-semibold text-ink">{it.n}</span>
        </span>
      ))}
    </div>
  );
}
