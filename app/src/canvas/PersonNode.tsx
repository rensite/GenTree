import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { memo } from 'react';
import { formatYears, initials } from '../lib/date';
import { useMediaBlob } from '../lib/useMediaBlob';
import { useTreeStore } from '../store/treeStore';
import type { Persona } from '../types';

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
        <div className="min-w-0">
          <div className="font-semibold text-sm leading-tight truncate">
            {p.firstName} {p.lastName ?? ''}
          </div>
          <div className="text-muted text-xs mt-0.5">{formatYears(p)}</div>
          {place && <div className="text-muted text-xs truncate">{place}</div>}
        </div>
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
