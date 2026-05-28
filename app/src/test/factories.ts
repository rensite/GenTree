import type { Persona, Relationship } from '../types';

const TS = '2024-01-01T00:00:00.000Z';

export function makePersona(p: Partial<Persona> & { id: string; firstName: string }): Persona {
  return {
    lastName: undefined,
    mediaIds: [],
    storyIds: [],
    position: { x: 0, y: 0 },
    createdAt: TS,
    updatedAt: TS,
    ...p,
  };
}

export function makeRel(
  r: Partial<Relationship> & {
    id: string;
    type: Relationship['type'];
    fromPersonaId: string;
    toPersonaId: string;
  }
): Relationship {
  return {
    createdAt: TS,
    updatedAt: TS,
    ...r,
  };
}

export function asMap<T extends { id: string }>(items: T[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const it of items) out[it.id] = it;
  return out;
}
