import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import type { Relationship } from '../types';

export type RelationshipRfEdge = Edge<{ relationship: Relationship }, 'rel'>;

export function RelationshipEdge(props: EdgeProps<RelationshipRfEdge>) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, id } = props;
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  const r = data?.relationship;

  const style: React.CSSProperties = { strokeWidth: 1.5 };
  let label = '';

  if (r?.type === 'partner') {
    style.stroke = '#c0504d';
    style.strokeWidth = 2;
    const isMarriage = r.unionType === 'marriage' || !r.unionType;
    if (isMarriage) {
      const yr = r.startDate?.year ? String(r.startDate.year) : '';
      label = yr ? `⚭ ${yr}` : '⚭';
    }
    if (r.endReason === 'divorce') {
      style.strokeDasharray = '6 4';
      label = label ? `${label} · развод` : 'развод';
    }
  } else if (r?.type === 'parent-child') {
    style.stroke = '#5a5e6b';
    if (r.parentRole === 'adoptive' || r.parentRole === 'foster') {
      style.strokeDasharray = '6 4';
      label = r.parentRole === 'adoptive' ? 'приёмный' : 'воспитатель';
    } else if (r.parentRole === 'step') {
      style.strokeDasharray = '2 3';
      label = 'отчим/мачеха';
    }
  } else if (r?.type === 'custom') {
    style.stroke = '#2b6cb0';
    style.strokeDasharray = '2 4';
    label = r.customLabel ?? 'связь';
  } else if (r?.type === 'sibling') {
    style.stroke = '#cbd5e1';
    style.strokeWidth = 1;
  }

  return (
    <>
      <BaseEdge id={id} path={path} style={style} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
            }}
            className="bg-white border border-line rounded px-1.5 py-px text-[11px] text-muted shadow-soft"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
