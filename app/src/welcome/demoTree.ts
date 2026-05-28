import type { Tree, Persona, Relationship } from '../types';
import { SCHEMA_VERSION } from '../types';

const now = () => new Date().toISOString();

function person(p: Omit<Persona, 'mediaIds' | 'storyIds' | 'createdAt' | 'updatedAt'>): Persona {
  const ts = now();
  return { mediaIds: [], storyIds: [], createdAt: ts, updatedAt: ts, ...p };
}

function rel(r: Omit<Relationship, 'createdAt' | 'updatedAt'>): Relationship {
  const ts = now();
  return { createdAt: ts, updatedAt: ts, ...r };
}

const COL = { gp: 0, p: 1, ch: 2 };
const X_STEP = 280;
const Y = [80, 360, 640];

const personas: Persona[] = [
  person({
    id: 'p-alex3',
    firstName: 'Александр III',
    lastName: 'Романов',
    gender: 'male',
    birthDate: { year: 1845, month: 3, day: 10 },
    deathDate: { year: 1894, month: 11, day: 1 },
    birthPlace: 'Санкт-Петербург',
    deathPlace: 'Ливадия',
    occupation: 'Император Всероссийский',
    bio: 'Император Всероссийский с 1881 по 1894 год.',
    tags: ['Романовы', 'императоры'],
    position: { x: 0, y: Y[COL.gp] },
  }),
  person({
    id: 'p-maria-f',
    firstName: 'Мария Фёдоровна',
    maidenName: 'Дагмар Датская',
    gender: 'female',
    birthDate: { year: 1847, month: 11, day: 26 },
    deathDate: { year: 1928, month: 10, day: 13 },
    birthPlace: 'Копенгаген',
    deathPlace: 'Видёре',
    bio: 'Императрица, супруга Александра III.',
    tags: ['Романовы'],
    position: { x: X_STEP, y: Y[COL.gp] },
  }),

  person({
    id: 'p-nick2',
    firstName: 'Николай II',
    lastName: 'Романов',
    gender: 'male',
    birthDate: { year: 1868, month: 5, day: 18 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Царское Село',
    deathPlace: 'Екатеринбург',
    occupation: 'Император Всероссийский',
    bio: 'Последний император Всероссийский, 1894–1917.',
    tags: ['Романовы', 'императоры'],
    position: { x: -X_STEP / 2, y: Y[COL.p] },
  }),
  person({
    id: 'p-alix',
    firstName: 'Александра Фёдоровна',
    maidenName: 'Алиса Гессенская',
    gender: 'female',
    birthDate: { year: 1872, month: 6, day: 6 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Дармштадт',
    deathPlace: 'Екатеринбург',
    bio: 'Супруга Николая II.',
    tags: ['Романовы'],
    position: { x: X_STEP * 1.5, y: Y[COL.p] },
  }),

  person({
    id: 'p-olga',
    firstName: 'Ольга',
    lastName: 'Романова',
    gender: 'female',
    birthDate: { year: 1895, month: 11, day: 15 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Царское Село',
    deathPlace: 'Екатеринбург',
    tags: ['Романовы', 'дети Николая II'],
    position: { x: -X_STEP * 1.5, y: Y[COL.ch] },
  }),
  person({
    id: 'p-tatiana',
    firstName: 'Татьяна',
    lastName: 'Романова',
    gender: 'female',
    birthDate: { year: 1897, month: 6, day: 10 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Петергоф',
    deathPlace: 'Екатеринбург',
    tags: ['Романовы', 'дети Николая II'],
    position: { x: -X_STEP / 2, y: Y[COL.ch] },
  }),
  person({
    id: 'p-maria',
    firstName: 'Мария',
    lastName: 'Романова',
    gender: 'female',
    birthDate: { year: 1899, month: 6, day: 26 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Петергоф',
    deathPlace: 'Екатеринбург',
    tags: ['Романовы', 'дети Николая II'],
    position: { x: X_STEP / 2, y: Y[COL.ch] },
  }),
  person({
    id: 'p-anastasia',
    firstName: 'Анастасия',
    lastName: 'Романова',
    gender: 'female',
    birthDate: { year: 1901, month: 6, day: 18 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Петергоф',
    deathPlace: 'Екатеринбург',
    tags: ['Романовы', 'дети Николая II'],
    position: { x: X_STEP * 1.5, y: Y[COL.ch] },
  }),
  person({
    id: 'p-alexei',
    firstName: 'Алексей',
    lastName: 'Романов',
    gender: 'male',
    birthDate: { year: 1904, month: 8, day: 12 },
    deathDate: { year: 1918, month: 7, day: 17 },
    birthPlace: 'Петергоф',
    deathPlace: 'Екатеринбург',
    bio: 'Цесаревич, наследник престола.',
    tags: ['Романовы', 'дети Николая II'],
    position: { x: X_STEP * 2.5, y: Y[COL.ch] },
  }),
];

const relationships: Relationship[] = [
  rel({
    id: 'r-marr-alex3-maria',
    type: 'partner',
    fromPersonaId: 'p-alex3',
    toPersonaId: 'p-maria-f',
    unionType: 'marriage',
    startDate: { year: 1866, month: 11, day: 9 },
    endDate: { year: 1894, month: 11, day: 1 },
    endReason: 'death',
  }),
  rel({
    id: 'r-marr-nick-alix',
    type: 'partner',
    fromPersonaId: 'p-nick2',
    toPersonaId: 'p-alix',
    unionType: 'marriage',
    startDate: { year: 1894, month: 11, day: 26 },
    endDate: { year: 1918, month: 7, day: 17 },
    endReason: 'death',
  }),
];

const parents: Array<[string, string]> = [
  ['p-alex3', 'p-nick2'],
  ['p-maria-f', 'p-nick2'],
  ['p-nick2', 'p-olga'],
  ['p-alix', 'p-olga'],
  ['p-nick2', 'p-tatiana'],
  ['p-alix', 'p-tatiana'],
  ['p-nick2', 'p-maria'],
  ['p-alix', 'p-maria'],
  ['p-nick2', 'p-anastasia'],
  ['p-alix', 'p-anastasia'],
  ['p-nick2', 'p-alexei'],
  ['p-alix', 'p-alexei'],
];
for (const [parent, child] of parents) {
  relationships.push(
    rel({
      id: `r-pc-${parent}-${child}`,
      type: 'parent-child',
      fromPersonaId: parent,
      toPersonaId: child,
      parentRole: 'biological',
    })
  );
}

export function makeDemoTree(): Tree {
  const ts = now();
  const personasMap: Record<string, Persona> = {};
  for (const p of personas) personasMap[p.id] = p;
  const relsMap: Record<string, Relationship> = {};
  for (const r of relationships) relsMap[r.id] = r;

  return {
    id: 'tree-demo',
    name: 'Семья Романовых',
    description: 'Демо-древо. Александр III, Николай II и его дети.',
    personas: personasMap,
    relationships: relsMap,
    media: {},
    stories: {},
    canvas: { viewport: { x: 0, y: 0, zoom: 0.8 } },
    schemaVersion: SCHEMA_VERSION,
    createdAt: ts,
    updatedAt: ts,
  };
}
