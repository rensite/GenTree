import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { useTreeStore } from '../store/treeStore';
import type { Relationship } from '../types';

export type RelationshipRfEdge = Edge<
  {
    relationship: Relationship;
    /** True when bloodline mode is on and this edge is outside the bloodline. */
    dimmed?: boolean;
  },
  'rel'
>;

export function RelationshipEdge(props: EdgeProps<RelationshipRfEdge>) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, id, selected } =
    props;
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  const r = data?.relationship;

  const editingId = useTreeStore((s) => s.editingEdgeId);
  const setEditingEdge = useTreeStore((s) => s.setEditingEdge);
  const updateRel = useTreeStore((s) => s.updateRelationship);
  const isEditing = editingId === id;

  const style: React.CSSProperties = { strokeWidth: 1.5 };
  let autoLabel = '';

  if (r?.type === 'partner') {
    style.stroke = '#c0504d';
    style.strokeWidth = 2;
    const isMarriage = r.unionType === 'marriage' || !r.unionType;
    if (isMarriage) {
      const yr = r.startDate?.year ? String(r.startDate.year) : '';
      autoLabel = yr ? `⚭ ${yr}` : '⚭';
    }
    if (r.endReason === 'divorce') {
      style.strokeDasharray = '6 4';
      autoLabel = autoLabel ? `${autoLabel} · развод` : 'развод';
    }
  } else if (r?.type === 'parent-child') {
    style.stroke = '#5a5e6b';
    if (r.parentRole === 'adoptive' || r.parentRole === 'foster') {
      style.strokeDasharray = '6 4';
      autoLabel = r.parentRole === 'adoptive' ? 'приёмный' : 'воспитатель';
    } else if (r.parentRole === 'step') {
      style.strokeDasharray = '2 3';
      autoLabel = 'отчим/мачеха';
    }
  } else if (r?.type === 'custom') {
    style.stroke = '#2b6cb0';
    style.strokeDasharray = '2 4';
    autoLabel = 'связь';
  } else if (r?.type === 'sibling') {
    style.stroke = '#cbd5e1';
    style.strokeWidth = 1;
  }

  if (selected) {
    style.stroke = '#2b6cb0';
    style.strokeWidth = (style.strokeWidth as number) + 1;
  }

  const dimmed = data?.dimmed === true;
  if (dimmed) style.opacity = 0.15;

  const label = r?.customLabel ?? autoLabel;

  return (
    <>
      <BaseEdge id={id} path={path} style={style} interactionWidth={20} />
      {(label || isEditing) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
              opacity: dimmed ? 0.15 : undefined,
            }}
            className="nodrag nopan"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditingEdge(id);
            }}
          >
            {isEditing && r ? (
              <EdgeLabelInput
                initial={r.customLabel ?? autoLabel}
                placeholder={autoLabel || 'название связи'}
                onCommit={(value) => {
                  updateRel(id, { customLabel: value || undefined });
                  setEditingEdge(null);
                }}
                onCancel={() => setEditingEdge(null)}
              />
            ) : (
              <span className="bg-white border border-line rounded px-1.5 py-px text-[11px] text-muted shadow-soft cursor-pointer">
                {label}
              </span>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

function EdgeLabelInput({
  initial,
  placeholder,
  onCommit,
  onCancel,
}: {
  initial: string;
  placeholder: string;
  onCommit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  return (
    <input
      ref={ref}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onCommit(value.trim());
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }}
      onBlur={() => onCommit(value.trim())}
      placeholder={placeholder}
      className="bg-white border border-accent rounded px-1.5 py-0.5 text-[11px] text-ink shadow-soft min-w-[120px] focus:outline-none"
    />
  );
}
