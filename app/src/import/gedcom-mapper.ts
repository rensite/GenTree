import type { Persona, Relationship, Story, Tree } from '../types';
import { parseTree, SCHEMA_VERSION } from '../types';
import { parseGedcomDate } from './gedcom-date';
import {
  childrenOfType,
  findChildValue,
  firstChildOfType,
  parseGedcom,
  valueOf,
  type GedNode,
} from './gedcom-parser';

const pointerOf = (n: GedNode | undefined): string | undefined =>
  (n?.data?.pointer as string | undefined) ?? valueOf(n);

export type ImportReport = {
  personasImported: number;
  relationshipsImported: number;
  notesAsStories: number;
  datesUnparsed: number;
  warnings: string[];
};

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function parseGedcomName(raw: string | undefined): {
  firstName: string;
  lastName?: string;
} {
  if (!raw) return { firstName: 'Без имени' };
  const m = raw.match(/^(.*?)\/(.*?)\/(.*)$/);
  if (m) {
    const first = m[1].trim();
    const surname = m[2].trim();
    return {
      firstName: first || 'Без имени',
      lastName: surname || undefined,
    };
  }
  return { firstName: raw.trim() || 'Без имени' };
}

function parseEvent(
  indi: GedNode,
  eventTag: string,
  report: ImportReport
): { date?: Persona['birthDate']; place?: string } {
  const ev = firstChildOfType(indi, eventTag);
  if (!ev) return {};
  const dateStr = valueOf(firstChildOfType(ev, 'DATE'));
  const date = parseGedcomDate(dateStr);
  if (dateStr && !date) report.datesUnparsed += 1;
  const place = valueOf(firstChildOfType(ev, 'PLAC'));
  return { date, place };
}

function genderFromSex(sex: string | undefined): Persona['gender'] {
  switch ((sex ?? '').toUpperCase()) {
    case 'M':
      return 'male';
    case 'F':
      return 'female';
    case 'U':
      return 'unknown';
    default:
      return sex ? 'other' : 'unknown';
  }
}

export function mapGedcomToTree(text: string): {
  tree: Tree;
  report: ImportReport;
} {
  const root = parseGedcom(text);
  const report: ImportReport = {
    personasImported: 0,
    relationshipsImported: 0,
    notesAsStories: 0,
    datesUnparsed: 0,
    warnings: [],
  };

  const personas: Record<string, Persona> = {};
  const relationships: Record<string, Relationship> = {};
  const stories: Record<string, Story> = {};
  const ts = new Date().toISOString();
  const xrefToPersona: Map<string, string> = new Map();

  const indiNodes = childrenOfType(root, 'INDI');
  for (const indi of indiNodes) {
    const xref = indi.data?.xref_id;
    if (!xref) continue;

    const nameRaw = findChildValue(indi, ['NAME']);
    const { firstName, lastName } = parseGedcomName(nameRaw);
    const sex = findChildValue(indi, ['SEX']);
    const birth = parseEvent(indi, 'BIRT', report);
    const death = parseEvent(indi, 'DEAT', report);
    const occupation = findChildValue(indi, ['OCCU']);

    const id = uid('p');
    const persona: Persona = {
      id,
      firstName,
      lastName,
      gender: genderFromSex(sex),
      birthDate: birth.date,
      birthPlace: birth.place,
      deathDate: death.date,
      deathPlace: death.place,
      isLiving: !death.date ? undefined : false,
      occupation,
      mediaIds: [],
      storyIds: [],
      position: { x: 0, y: 0 },
      createdAt: ts,
      updatedAt: ts,
    };
    personas[id] = persona;
    xrefToPersona.set(xref, id);
    report.personasImported += 1;

    for (const note of childrenOfType(indi, 'NOTE')) {
      const body = (valueOf(note) ?? '').trim();
      if (!body) continue;
      const sid = uid('s');
      stories[sid] = {
        id: sid,
        title: `Заметка о ${firstName}`,
        body,
        personaIds: [id],
        createdAt: ts,
        updatedAt: ts,
      };
      persona.storyIds.push(sid);
      report.notesAsStories += 1;
    }
  }

  const famNodes = childrenOfType(root, 'FAM');
  for (const fam of famNodes) {
    const husbXref = pointerOf(firstChildOfType(fam, 'HUSB'));
    const wifeXref = pointerOf(firstChildOfType(fam, 'WIFE'));
    const husbId = husbXref ? xrefToPersona.get(husbXref) : undefined;
    const wifeId = wifeXref ? xrefToPersona.get(wifeXref) : undefined;

    if (husbId && wifeId) {
      const rid = uid('r');
      const marrEv = firstChildOfType(fam, 'MARR');
      const divEv = firstChildOfType(fam, 'DIV');
      const marrDateStr = marrEv ? valueOf(firstChildOfType(marrEv, 'DATE')) : undefined;
      const divDateStr = divEv ? valueOf(firstChildOfType(divEv, 'DATE')) : undefined;
      const marrDate = parseGedcomDate(marrDateStr);
      if (marrDateStr && !marrDate) report.datesUnparsed += 1;
      const divDate = parseGedcomDate(divDateStr);
      if (divDateStr && !divDate) report.datesUnparsed += 1;

      relationships[rid] = {
        id: rid,
        type: 'partner',
        fromPersonaId: husbId,
        toPersonaId: wifeId,
        unionType: 'marriage',
        startDate: marrDate,
        endDate: divDate,
        endReason: divDate ? 'divorce' : null,
        createdAt: ts,
        updatedAt: ts,
      };
      report.relationshipsImported += 1;
    } else if ((husbId || wifeId) && !husbId !== !wifeId) {
      // single-parent FAM: skip partner edge, children still attach
    }

    const parentIds = [husbId, wifeId].filter((x): x is string => Boolean(x));
    for (const childNode of childrenOfType(fam, 'CHIL')) {
      const childXref = pointerOf(childNode);
      const childId = childXref ? xrefToPersona.get(childXref) : undefined;
      if (!childId) continue;
      for (const parentId of parentIds) {
        const rid = uid('r');
        relationships[rid] = {
          id: rid,
          type: 'parent-child',
          fromPersonaId: parentId,
          toPersonaId: childId,
          parentRole: 'biological',
          createdAt: ts,
          updatedAt: ts,
        };
        report.relationshipsImported += 1;
      }
    }

    for (const note of childrenOfType(fam, 'NOTE')) {
      const body = (valueOf(note) ?? '').trim();
      if (!body || parentIds.length === 0) continue;
      const sid = uid('s');
      stories[sid] = {
        id: sid,
        title: 'Заметка о семье',
        body,
        personaIds: parentIds,
        createdAt: ts,
        updatedAt: ts,
      };
      for (const pid of parentIds) {
        const p = personas[pid];
        if (p) p.storyIds.push(sid);
      }
      report.notesAsStories += 1;
    }
  }

  const tree: Tree = {
    id: uid('tree'),
    name: 'Импорт GEDCOM',
    description: `Импортировано ${report.personasImported} персон`,
    personas,
    relationships,
    media: {},
    stories,
    canvas: { viewport: { x: 0, y: 0, zoom: 1 } },
    schemaVersion: SCHEMA_VERSION,
    createdAt: ts,
    updatedAt: ts,
  };

  // Validate our own mapper output before it can reach the store — guards
  // against a malformed GEDCOM producing a structurally broken tree.
  return { tree: parseTree(tree), report };
}
