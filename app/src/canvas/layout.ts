import dagre from '@dagrejs/dagre';
import type { Persona, Relationship } from '../types';

const NODE_W = 220;
const NODE_H = 110;
const PARTNER_GAP = 60;

export function autoLayout(
  personas: Record<string, Persona>,
  relationships: Record<string, Relationship>
): Record<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 80, ranksep: 120, marginx: 40, marginy: 40 });
  g.setDefaultEdgeLabel(() => ({}));
  g.setDefaultNodeLabel(() => ({}));

  for (const p of Object.values(personas)) {
    g.setNode(p.id, { width: NODE_W, height: NODE_H });
  }

  // Only parent-child edges drive ranking. Partner edges are post-processed
  // so couples land side-by-side rather than stacked.
  const seen = new Set<string>();
  for (const r of Object.values(relationships)) {
    if (r.type !== 'parent-child') continue;
    if (!personas[r.fromPersonaId] || !personas[r.toPersonaId]) continue;
    const key = `${r.fromPersonaId}->${r.toPersonaId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    g.setEdge(r.fromPersonaId, r.toPersonaId);
  }

  dagre.layout(g);

  const positions: Record<string, { x: number; y: number }> = {};
  for (const id of Object.keys(personas)) {
    const node = g.node(id);
    if (node && typeof node.x === 'number' && typeof node.y === 'number') {
      positions[id] = { x: node.x - NODE_W / 2, y: node.y - NODE_H / 2 };
    } else {
      positions[id] = personas[id].position;
    }
  }

  // Snap partners onto the same row, placed adjacent to their anchor.
  // The anchor is whichever partner has more parent-child connections —
  // i.e. likely already correctly placed by dagre as a parent in the tree.
  const partnerRels = Object.values(relationships).filter((r) => r.type === 'partner');
  const childCount: Record<string, number> = {};
  for (const r of Object.values(relationships)) {
    if (r.type !== 'parent-child') continue;
    childCount[r.fromPersonaId] = (childCount[r.fromPersonaId] ?? 0) + 1;
  }

  for (const r of partnerRels) {
    const a = positions[r.fromPersonaId];
    const b = positions[r.toPersonaId];
    if (!a || !b) continue;
    const aWeight = childCount[r.fromPersonaId] ?? 0;
    const bWeight = childCount[r.toPersonaId] ?? 0;
    const anchorIsA = aWeight >= bWeight;
    const anchor = anchorIsA ? a : b;
    const mover = anchorIsA ? b : a;
    const moverId = anchorIsA ? r.toPersonaId : r.fromPersonaId;

    // Place mover to the right of anchor; shift any colliding nodes.
    const targetX = anchor.x + NODE_W + PARTNER_GAP;
    const targetY = anchor.y;
    const dx = targetX - mover.x;
    const dy = targetY - mover.y;
    mover.x = targetX;
    mover.y = targetY;

    // Shift descendants of mover by same delta so subtree stays attached.
    if (dx !== 0 || dy !== 0) {
      const descendants = collectDescendants(moverId, relationships);
      for (const did of descendants) {
        const pos = positions[did];
        if (pos) {
          pos.x += dx;
          pos.y += dy;
        }
      }
    }
  }

  return positions;
}

function collectDescendants(
  rootId: string,
  relationships: Record<string, Relationship>
): Set<string> {
  const result = new Set<string>();
  const queue = [rootId];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const r of Object.values(relationships)) {
      if (r.type !== 'parent-child' || r.fromPersonaId !== cur) continue;
      if (result.has(r.toPersonaId)) continue;
      result.add(r.toPersonaId);
      queue.push(r.toPersonaId);
    }
  }
  return result;
}
