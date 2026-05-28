import dagre from '@dagrejs/dagre';
import type { Persona, Relationship } from '../types';

const NODE_W = 220;
const NODE_H = 110;

export function autoLayout(
  personas: Record<string, Persona>,
  relationships: Record<string, Relationship>
): Record<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 100, marginx: 40, marginy: 40 });
  g.setDefaultEdgeLabel(() => ({}));
  g.setDefaultNodeLabel(() => ({}));

  for (const p of Object.values(personas)) {
    g.setNode(p.id, { width: NODE_W, height: NODE_H });
  }

  const seen = new Set<string>();
  for (const r of Object.values(relationships)) {
    if (!personas[r.fromPersonaId] || !personas[r.toPersonaId]) continue;
    if (r.type !== 'parent-child' && r.type !== 'partner') continue;
    const key = `${r.fromPersonaId}->${r.toPersonaId}`;
    const reverse = `${r.toPersonaId}->${r.fromPersonaId}`;
    if (seen.has(key) || seen.has(reverse)) continue;
    seen.add(key);

    if (r.type === 'parent-child') {
      g.setEdge(r.fromPersonaId, r.toPersonaId);
    } else {
      // partner: weak constraint, just so dagre puts them on adjacent ranks
      g.setEdge(r.fromPersonaId, r.toPersonaId, { minlen: 1, weight: 0.5 });
    }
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
  return positions;
}
