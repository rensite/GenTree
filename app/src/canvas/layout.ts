import dagre from '@dagrejs/dagre';
import type { Persona, Relationship } from '../types';

const NODE_W = 220;
const NODE_H = 110;
const PARTNER_GAP = 60;
const NODE_SEP = 60;
const RANK_SEP = 140;

/**
 * Classic genealogy layout: strict generation rows, partners side by side.
 *
 * Partners are merged into a single dagre node (a "unit") whose width covers
 * all members, and parent-child edges connect units. Dagre then produces a
 * proper tree — every generation on its own row, children centered under
 * their parents — and each unit is expanded back into individual personas
 * placed shoulder to shoulder. No post-hoc snapping/shifting is needed, so
 * nothing can collide or drift off its generation row.
 */
export function autoLayout(
  personas: Record<string, Persona>,
  relationships: Record<string, Relationship>
): Record<string, { x: number; y: number }> {
  const unitOf = buildPartnerUnits(personas, relationships);

  // Collect unit members in persona-insertion order so layout is deterministic.
  const members = new Map<string, string[]>();
  for (const p of Object.values(personas)) {
    const u = unitOf.get(p.id) ?? p.id;
    const list = members.get(u);
    if (list) list.push(p.id);
    else members.set(u, [p.id]);
  }

  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: 'TB',
    nodesep: NODE_SEP,
    ranksep: RANK_SEP,
    marginx: 40,
    marginy: 40,
  });
  g.setDefaultEdgeLabel(() => ({}));
  g.setDefaultNodeLabel(() => ({}));

  for (const [unit, ids] of members) {
    g.setNode(unit, {
      width: ids.length * NODE_W + (ids.length - 1) * PARTNER_GAP,
      height: NODE_H,
    });
  }

  // Only parent-child edges drive ranking, remapped onto units.
  const seen = new Set<string>();
  for (const r of Object.values(relationships)) {
    if (r.type !== 'parent-child') continue;
    if (!personas[r.fromPersonaId] || !personas[r.toPersonaId]) continue;
    const from = unitOf.get(r.fromPersonaId) ?? r.fromPersonaId;
    const to = unitOf.get(r.toPersonaId) ?? r.toPersonaId;
    // Both parents of a child live in one unit, so their two parent-child
    // edges collapse into one unit edge; a same-unit edge (bad data —
    // partners who are also parent/child) would make dagre cycle, skip it.
    if (from === to) continue;
    const key = `${from}->${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    g.setEdge(from, to);
  }

  dagre.layout(g);

  // Expand units back into individual persona positions.
  const positions: Record<string, { x: number; y: number }> = {};
  for (const [unit, ids] of members) {
    const node = g.node(unit);
    if (!node || typeof node.x !== 'number' || typeof node.y !== 'number') {
      for (const id of ids) positions[id] = personas[id].position;
      continue;
    }
    const width = ids.length * NODE_W + (ids.length - 1) * PARTNER_GAP;
    const startX = node.x - width / 2;
    const y = node.y - NODE_H / 2;
    ids.forEach((id, i) => {
      positions[id] = { x: startX + i * (NODE_W + PARTNER_GAP), y };
    });
  }

  return positions;
}

/**
 * Union-find over partner relationships: every persona connected through
 * partner edges ends up in one unit (a chain A–B, B–C forms a 3-wide unit).
 * Returns a map persona id → unit root id (a partnerless persona maps to itself).
 */
function buildPartnerUnits(
  personas: Record<string, Persona>,
  relationships: Record<string, Relationship>
): Map<string, string> {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== undefined && parent.get(root) !== root) {
      root = parent.get(root)!;
    }
    return root;
  };
  for (const r of Object.values(relationships)) {
    if (r.type !== 'partner') continue;
    if (!personas[r.fromPersonaId] || !personas[r.toPersonaId]) continue;
    const a = find(r.fromPersonaId);
    const b = find(r.toPersonaId);
    if (a !== b) parent.set(b, a);
  }
  const unitOf = new Map<string, string>();
  for (const id of Object.keys(personas)) unitOf.set(id, find(id));
  return unitOf;
}
