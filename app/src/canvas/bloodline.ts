import type { Relationship } from '../types';

export type Bloodline = {
  /** The selected persona, all their ancestors and all their descendants. */
  personaIds: Set<string>;
  /** Every relationship whose both endpoints are inside the bloodline. */
  relationshipIds: Set<string>;
};

/**
 * Compute the bloodline of a persona: the persona itself, everyone reachable
 * upward through parent-child edges (ancestors) and downward (descendants).
 * Convention: `fromPersonaId` is the parent, `toPersonaId` is the child.
 *
 * Siblings, uncles/aunts and partners are NOT part of the bloodline — only the
 * direct ancestor/descendant chain. Cycles in the data (bad imports) are
 * tolerated: each persona is visited at most once per direction.
 */
export function bloodlineOf(
  personaId: string,
  relationships: Record<string, Relationship>
): Bloodline {
  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  for (const r of Object.values(relationships)) {
    if (r.type !== 'parent-child') continue;
    push(parentsOf, r.toPersonaId, r.fromPersonaId);
    push(childrenOf, r.fromPersonaId, r.toPersonaId);
  }

  const personaIds = new Set<string>([personaId]);
  walk(personaId, parentsOf, personaIds); // ancestors
  walk(personaId, childrenOf, personaIds); // descendants

  const relationshipIds = new Set<string>();
  for (const r of Object.values(relationships)) {
    if (personaIds.has(r.fromPersonaId) && personaIds.has(r.toPersonaId)) {
      relationshipIds.add(r.id);
    }
  }
  return { personaIds, relationshipIds };
}

function push(map: Map<string, string[]>, key: string, value: string): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** BFS from `start` following `next`, adding every reached id to `out`. */
function walk(start: string, next: Map<string, string[]>, out: Set<string>): void {
  const queue = [start];
  const visited = new Set<string>([start]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const n of next.get(cur) ?? []) {
      if (visited.has(n)) continue;
      visited.add(n);
      out.add(n);
      queue.push(n);
    }
  }
}
