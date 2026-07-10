import { describe, expect, it } from 'vitest';
import { bloodlineOf } from './bloodline';
import type { Relationship, RelationshipType } from '../types';

let seq = 0;
function rel(
  from: string,
  to: string,
  type: RelationshipType = 'parent-child'
): Relationship {
  const id = `r${seq++}`;
  return {
    id,
    type,
    fromPersonaId: from,
    toPersonaId: to,
    createdAt: '2020-01-01T00:00:00.000Z',
    updatedAt: '2020-01-01T00:00:00.000Z',
  };
}

function byId(rels: Relationship[]): Record<string, Relationship> {
  return Object.fromEntries(rels.map((r) => [r.id, r]));
}

// Family used across tests:
//   grandpa ─┬─> dad ──> me ──> kid ──> grandkid
//            └─> uncle
//   mom ──> me;  wife ~ me (partner);  bro (child of dad & mom)
function family() {
  return {
    gd: rel('grandpa', 'dad'),
    gu: rel('grandpa', 'uncle'),
    dm: rel('dad', 'me'),
    mm: rel('mom', 'me'),
    db: rel('dad', 'bro'),
    mb: rel('mom', 'bro'),
    mk: rel('me', 'kid'),
    kg: rel('kid', 'grandkid'),
    wife: rel('me', 'wife', 'partner'),
    sib: rel('me', 'bro', 'sibling'),
  };
}

describe('bloodlineOf', () => {
  it('includes self, all ancestors and all descendants', () => {
    const f = family();
    const { personaIds } = bloodlineOf('me', byId(Object.values(f)));
    expect(personaIds).toEqual(
      new Set(['me', 'dad', 'mom', 'grandpa', 'kid', 'grandkid'])
    );
  });

  it('excludes siblings, uncles and partners', () => {
    const f = family();
    const { personaIds } = bloodlineOf('me', byId(Object.values(f)));
    expect(personaIds.has('bro')).toBe(false);
    expect(personaIds.has('uncle')).toBe(false);
    expect(personaIds.has('wife')).toBe(false);
  });

  it('includes only relationships with both endpoints inside the bloodline', () => {
    const f = family();
    const { relationshipIds } = bloodlineOf('me', byId(Object.values(f)));
    expect(relationshipIds).toEqual(
      new Set([f.gd.id, f.dm.id, f.mm.id, f.mk.id, f.kg.id])
    );
  });

  it('from a leaf descendant, walks the whole chain upward', () => {
    const f = family();
    const { personaIds } = bloodlineOf('grandkid', byId(Object.values(f)));
    expect(personaIds).toEqual(
      new Set(['grandkid', 'kid', 'me', 'dad', 'mom', 'grandpa'])
    );
  });

  it('returns just the persona when it has no parent-child edges', () => {
    const f = family();
    const { personaIds, relationshipIds } = bloodlineOf(
      'wife',
      byId(Object.values(f))
    );
    expect(personaIds).toEqual(new Set(['wife']));
    expect(relationshipIds.size).toBe(0);
  });

  it('handles an empty relationship map', () => {
    const { personaIds, relationshipIds } = bloodlineOf('me', {});
    expect(personaIds).toEqual(new Set(['me']));
    expect(relationshipIds.size).toBe(0);
  });

  it('tolerates cycles in bad data without hanging', () => {
    const a = rel('a', 'b');
    const b = rel('b', 'c');
    const c = rel('c', 'a'); // cycle: a -> b -> c -> a
    const { personaIds } = bloodlineOf('a', byId([a, b, c]));
    expect(personaIds).toEqual(new Set(['a', 'b', 'c']));
  });

  it('counts duplicate parent-child edges once', () => {
    const r1 = rel('dad', 'me');
    const r2 = rel('dad', 'me');
    const { personaIds, relationshipIds } = bloodlineOf('me', byId([r1, r2]));
    expect(personaIds).toEqual(new Set(['me', 'dad']));
    // Both duplicate edges connect bloodline members, so both are included.
    expect(relationshipIds).toEqual(new Set([r1.id, r2.id]));
  });
});
