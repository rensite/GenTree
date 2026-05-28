import { describe, expect, it } from 'vitest';
import { mapGedcomToTree } from './gedcom-mapper';

const GED_BASIC = `0 HEAD
1 SOUR test
0 @I1@ INDI
1 NAME John /Doe/
1 SEX M
1 BIRT
2 DATE 12 APR 1900
2 PLAC London
1 DEAT
2 DATE 5 MAY 1970
1 OCCU Carpenter
0 @I2@ INDI
1 NAME Jane /Doe/
1 SEX F
1 BIRT
2 DATE ABT 1905
0 @I3@ INDI
1 NAME Junior /Doe/
1 SEX M
1 BIRT
2 DATE 1930
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE 15 JUN 1928
0 TRLR
`;

describe('mapGedcomToTree', () => {
  it('imports three personas with names parsed', () => {
    const { tree, report } = mapGedcomToTree(GED_BASIC);
    expect(report.personasImported).toBe(3);
    const names = Object.values(tree.personas).map((p) => `${p.firstName} ${p.lastName ?? ''}`.trim());
    expect(names).toEqual(expect.arrayContaining(['John Doe', 'Jane Doe', 'Junior Doe']));
  });

  it('parses gender from SEX tag', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const john = Object.values(tree.personas).find((p) => p.firstName === 'John');
    const jane = Object.values(tree.personas).find((p) => p.firstName === 'Jane');
    expect(john?.gender).toBe('male');
    expect(jane?.gender).toBe('female');
  });

  it('parses birth event with date and place', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const john = Object.values(tree.personas).find((p) => p.firstName === 'John');
    expect(john?.birthDate).toEqual({ day: 12, month: 4, year: 1900 });
    expect(john?.birthPlace).toBe('London');
  });

  it('marks deceased when DEAT is present, leaves isLiving undefined otherwise', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const john = Object.values(tree.personas).find((p) => p.firstName === 'John');
    const jane = Object.values(tree.personas).find((p) => p.firstName === 'Jane');
    expect(john?.isLiving).toBe(false);
    expect(jane?.isLiving).toBeUndefined();
  });

  it('parses approximate dates with ABT prefix', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const jane = Object.values(tree.personas).find((p) => p.firstName === 'Jane');
    expect(jane?.birthDate).toMatchObject({ qualifier: 'about', approximate: true, year: 1905 });
  });

  it('creates a marriage partner relationship with start date', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const partner = Object.values(tree.relationships).find((r) => r.type === 'partner');
    expect(partner).toBeDefined();
    expect(partner?.unionType).toBe('marriage');
    expect(partner?.startDate).toEqual({ day: 15, month: 6, year: 1928 });
    expect(partner?.endReason).toBeNull();
  });

  it('creates parent-child links to BOTH parents', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const pcs = Object.values(tree.relationships).filter((r) => r.type === 'parent-child');
    expect(pcs).toHaveLength(2);
    const childIds = new Set(pcs.map((r) => r.toPersonaId));
    expect(childIds.size).toBe(1); // both edges point to the same child
  });

  it('records occupation', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    const john = Object.values(tree.personas).find((p) => p.firstName === 'John');
    expect(john?.occupation).toBe('Carpenter');
  });

  it('counts unparseable dates in the report', () => {
    const badGed = `0 HEAD
0 @I1@ INDI
1 NAME A /B/
1 BIRT
2 DATE GARBAGE
0 TRLR
`;
    const { report } = mapGedcomToTree(badGed);
    expect(report.datesUnparsed).toBe(1);
  });

  it('converts NOTEs on INDI into stories linked to that persona', () => {
    const gedWithNote = `0 HEAD
0 @I1@ INDI
1 NAME Note /Bearer/
1 NOTE A short biographical note.
0 TRLR
`;
    const { tree, report } = mapGedcomToTree(gedWithNote);
    expect(report.notesAsStories).toBe(1);
    const story = Object.values(tree.stories)[0];
    expect(story).toBeDefined();
    const persona = Object.values(tree.personas)[0];
    expect(persona.storyIds).toContain(story.id);
    expect(story.personaIds).toContain(persona.id);
  });

  it('records divorce as end reason when DIV present', () => {
    const gedDiv = `0 HEAD
0 @I1@ INDI
1 NAME A /X/
1 SEX M
0 @I2@ INDI
1 NAME B /Y/
1 SEX F
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 MARR
2 DATE 1900
1 DIV
2 DATE 1910
0 TRLR
`;
    const { tree } = mapGedcomToTree(gedDiv);
    const partner = Object.values(tree.relationships).find((r) => r.type === 'partner');
    expect(partner?.endReason).toBe('divorce');
    expect(partner?.endDate).toEqual({ day: undefined, month: undefined, year: 1910 });
  });

  it('skips CHIL pointers that do not resolve to a known INDI', () => {
    const gedOrphan = `0 HEAD
0 @I1@ INDI
1 NAME P /P/
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @IGHOST@
0 TRLR
`;
    const { tree } = mapGedcomToTree(gedOrphan);
    const pcs = Object.values(tree.relationships).filter((r) => r.type === 'parent-child');
    expect(pcs).toHaveLength(0);
  });

  it('defaults missing name to "Без имени"', () => {
    const noName = `0 HEAD
0 @I1@ INDI
1 SEX U
0 TRLR
`;
    const { tree } = mapGedcomToTree(noName);
    const p = Object.values(tree.personas)[0];
    expect(p.firstName).toBe('Без имени');
    expect(p.gender).toBe('unknown');
  });

  it('sets schemaVersion and a tree id', () => {
    const { tree } = mapGedcomToTree(GED_BASIC);
    expect(tree.schemaVersion).toBeGreaterThan(0);
    expect(tree.id).toMatch(/^tree-/);
  });
});
