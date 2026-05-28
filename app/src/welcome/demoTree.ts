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

// ── Утиные истории / клан Маккряк ──────────────────────────────────────────
const DUCK_X_OFFSET = 1200;
const DX = 280;
const duckY = {
  gp: Y[COL.gp],
  p: Y[COL.p],
  ch: Y[COL.ch],
  gch: Y[COL.ch] + 280,
};

const duckPersonas: Persona[] = [
  person({
    id: 'p-fergus',
    firstName: 'Фергус',
    lastName: 'Маккряк',
    gender: 'male',
    birthDate: { year: 1815 },
    deathDate: { year: 1902 },
    birthPlace: 'Глазго, Шотландия',
    bio: 'Глава клана Маккряк. Отец Скруджа, Матильды и Гортензии.',
    tags: ['утки', 'клан Маккряк'],
    position: { x: DUCK_X_OFFSET, y: duckY.gp },
  }),
  person({
    id: 'p-downy',
    firstName: 'Дауни',
    maidenName: 'О’Дрейк',
    gender: 'female',
    birthDate: { year: 1810 },
    deathDate: { year: 1897 },
    birthPlace: 'Шотландия',
    bio: 'Супруга Фергуса Маккряка.',
    tags: ['утки', 'клан Маккряк'],
    position: { x: DUCK_X_OFFSET + DX, y: duckY.gp },
  }),

  person({
    id: 'p-scrooge',
    firstName: 'Скрудж',
    lastName: 'Макдак',
    gender: 'male',
    birthDate: { year: 1867 },
    birthPlace: 'Глазго, Шотландия',
    occupation: 'Миллиардер',
    bio: 'Самый богатый селезень в мире. Хозяин «Денежного хранилища» в Даксбурге.',
    tags: ['утки', 'клан Маккряк', 'Даксбург'],
    position: { x: DUCK_X_OFFSET - DX, y: duckY.p },
  }),
  person({
    id: 'p-matilda',
    firstName: 'Матильда',
    lastName: 'Макдак',
    gender: 'female',
    birthDate: { year: 1872 },
    bio: 'Сестра Скруджа. Жила в фамильном замке Маккряк.',
    tags: ['утки', 'клан Маккряк'],
    position: { x: DUCK_X_OFFSET, y: duckY.p },
  }),
  person({
    id: 'p-hortense',
    firstName: 'Гортензия',
    lastName: 'Макдак',
    gender: 'female',
    birthDate: { year: 1876 },
    deathDate: { year: 1922 },
    bio: 'Младшая сестра Скруджа. Мать Дональда и Деллы.',
    tags: ['утки', 'клан Маккряк'],
    position: { x: DUCK_X_OFFSET + DX, y: duckY.p },
  }),
  person({
    id: 'p-quackmore',
    firstName: 'Куакмор',
    lastName: 'Дак',
    gender: 'male',
    birthDate: { year: 1875 },
    bio: 'Супруг Гортензии. Известен взрывным характером.',
    tags: ['утки', 'клан Дак'],
    position: { x: DUCK_X_OFFSET + DX * 2, y: duckY.p },
  }),

  person({
    id: 'p-donald',
    firstName: 'Дональд',
    lastName: 'Дак',
    gender: 'male',
    birthDate: { year: 1920, month: 6, day: 9 },
    birthPlace: 'Даксбург',
    occupation: 'Моряк',
    bio: 'Племянник Скруджа. Опекун троих племянников.',
    tags: ['утки', 'клан Дак', 'Даксбург'],
    position: { x: DUCK_X_OFFSET + DX, y: duckY.ch },
  }),
  person({
    id: 'p-della',
    firstName: 'Делла',
    lastName: 'Дак',
    gender: 'female',
    birthDate: { year: 1920, month: 6, day: 9 },
    birthPlace: 'Даксбург',
    occupation: 'Лётчик-испытатель',
    bio: 'Сестра-близнец Дональда. Мать тройни.',
    tags: ['утки', 'клан Дак'],
    position: { x: DUCK_X_OFFSET + DX * 2, y: duckY.ch },
  }),

  person({
    id: 'p-billy',
    firstName: 'Билли',
    lastName: 'Дак',
    gender: 'male',
    birthDate: { year: 2005 },
    bio: 'Старший из тройни. Носит красное.',
    tags: ['утки', 'клан Дак', 'племянники'],
    position: { x: DUCK_X_OFFSET + DX, y: duckY.gch },
  }),
  person({
    id: 'p-willy',
    firstName: 'Вилли',
    lastName: 'Дак',
    gender: 'male',
    birthDate: { year: 2005 },
    bio: 'Средний из тройни. Носит синее.',
    tags: ['утки', 'клан Дак', 'племянники'],
    position: { x: DUCK_X_OFFSET + DX * 2, y: duckY.gch },
  }),
  person({
    id: 'p-dilly',
    firstName: 'Дилли',
    lastName: 'Дак',
    gender: 'male',
    birthDate: { year: 2005 },
    bio: 'Младший из тройни. Носит зелёное.',
    tags: ['утки', 'клан Дак', 'племянники'],
    position: { x: DUCK_X_OFFSET + DX * 3, y: duckY.gch },
  }),
];
personas.push(...duckPersonas);

const duckMarriages: Array<{
  id: string;
  from: string;
  to: string;
  year?: number;
  endYear?: number;
  endReason?: 'death';
}> = [
  { id: 'r-marr-fergus-downy', from: 'p-fergus', to: 'p-downy', year: 1840, endYear: 1897, endReason: 'death' },
  { id: 'r-marr-hortense-quackmore', from: 'p-hortense', to: 'p-quackmore', year: 1919, endYear: 1922, endReason: 'death' },
];
for (const m of duckMarriages) {
  relationships.push(
    rel({
      id: m.id,
      type: 'partner',
      fromPersonaId: m.from,
      toPersonaId: m.to,
      unionType: 'marriage',
      startDate: m.year ? { year: m.year } : undefined,
      endDate: m.endYear ? { year: m.endYear } : undefined,
      endReason: m.endReason ?? null,
    })
  );
}

const duckParents: Array<[string, string]> = [
  ['p-fergus', 'p-scrooge'],
  ['p-downy', 'p-scrooge'],
  ['p-fergus', 'p-matilda'],
  ['p-downy', 'p-matilda'],
  ['p-fergus', 'p-hortense'],
  ['p-downy', 'p-hortense'],
  ['p-hortense', 'p-donald'],
  ['p-quackmore', 'p-donald'],
  ['p-hortense', 'p-della'],
  ['p-quackmore', 'p-della'],
  ['p-della', 'p-billy'],
  ['p-della', 'p-willy'],
  ['p-della', 'p-dilly'],
];
for (const [parent, child] of duckParents) {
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

// Дядя-племянник — каноничная «утиная» связь Скрудж ↔ Дональд
relationships.push(
  rel({
    id: 'r-custom-scrooge-donald',
    type: 'custom',
    fromPersonaId: 'p-scrooge',
    toPersonaId: 'p-donald',
    customLabel: 'дядя',
  })
);

export function makeDemoTree(): Tree {
  const ts = now();
  const personasMap: Record<string, Persona> = {};
  for (const p of personas) personasMap[p.id] = p;
  const relsMap: Record<string, Relationship> = {};
  for (const r of relationships) relsMap[r.id] = r;

  return {
    id: 'tree-demo',
    name: 'Демо: Романовы и Маккряки',
    description: 'Два клана для демонстрации: Романовы (Александр III → Николай II → дети) и клан Маккряк-Дак из «Утиных историй» с Скруджем, Дональдом и племянниками.',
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
