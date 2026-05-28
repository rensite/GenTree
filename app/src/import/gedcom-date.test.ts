import { describe, expect, it } from 'vitest';
import { parseGedcomDate } from './gedcom-date';

describe('parseGedcomDate', () => {
  it('returns undefined for null/empty', () => {
    expect(parseGedcomDate(undefined)).toBeUndefined();
    expect(parseGedcomDate(null)).toBeUndefined();
    expect(parseGedcomDate('')).toBeUndefined();
    expect(parseGedcomDate('   ')).toBeUndefined();
  });

  it('parses full DD MON YYYY', () => {
    expect(parseGedcomDate('15 MAR 1905')).toEqual({ day: 15, month: 3, year: 1905 });
  });

  it('parses year-only', () => {
    expect(parseGedcomDate('1850')).toEqual({ day: undefined, month: undefined, year: 1850 });
  });

  it('parses month + year', () => {
    expect(parseGedcomDate('JUL 1920')).toEqual({ day: undefined, month: 7, year: 1920 });
  });

  it('handles all 12 month abbreviations', () => {
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    months.forEach((m, i) => {
      expect(parseGedcomDate(`${m} 2000`)?.month).toBe(i + 1);
    });
  });

  it('parses BEF / BEFORE qualifier', () => {
    expect(parseGedcomDate('BEF 1900')).toMatchObject({ qualifier: 'before', year: 1900 });
    expect(parseGedcomDate('BEFORE 1900')).toMatchObject({ qualifier: 'before', year: 1900 });
  });

  it('parses AFT / AFTER qualifier', () => {
    expect(parseGedcomDate('AFT 1900')).toMatchObject({ qualifier: 'after', year: 1900 });
    expect(parseGedcomDate('AFTER 1900')).toMatchObject({ qualifier: 'after', year: 1900 });
  });

  it('parses ABT / CIRCA / EST / CAL as approximate', () => {
    for (const head of ['ABT', 'ABOUT', 'CIRCA', 'EST', 'CAL']) {
      expect(parseGedcomDate(`${head} 1888`)).toMatchObject({
        qualifier: 'about',
        approximate: true,
        year: 1888,
      });
    }
  });

  it('parses BET … AND … as between with endYear', () => {
    expect(parseGedcomDate('BET 1900 AND 1910')).toMatchObject({
      qualifier: 'between',
      year: 1900,
      endYear: 1910,
    });
    expect(parseGedcomDate('BETWEEN 1900 AND 1910')).toMatchObject({
      qualifier: 'between',
      year: 1900,
      endYear: 1910,
    });
  });

  it('parses FROM … TO … as between', () => {
    expect(parseGedcomDate('FROM 1850 TO 1860')).toMatchObject({
      qualifier: 'between',
      year: 1850,
      endYear: 1860,
    });
  });

  it('parses FROM without TO as open-ended single date with `between` qualifier', () => {
    expect(parseGedcomDate('FROM 1850')).toMatchObject({
      qualifier: 'between',
      year: 1850,
      endYear: undefined,
    });
  });

  it('is case-insensitive on qualifiers and months', () => {
    expect(parseGedcomDate('bef 1900')).toMatchObject({ qualifier: 'before', year: 1900 });
    expect(parseGedcomDate('15 mar 1905')).toEqual({ day: 15, month: 3, year: 1905 });
  });

  it('returns undefined when BET has no AND', () => {
    expect(parseGedcomDate('BET 1900 1910')).toBeUndefined();
  });

  it('returns undefined for completely unparseable input', () => {
    expect(parseGedcomDate('NEVER')).toBeUndefined();
  });

  it('handles day with single digit', () => {
    expect(parseGedcomDate('3 APR 1900')).toEqual({ day: 3, month: 4, year: 1900 });
  });

  it('ignores out-of-range day numbers', () => {
    // Tokens >31 are treated as years if 3-4 digits, otherwise dropped.
    expect(parseGedcomDate('99 MAR 1900')).toEqual({ day: undefined, month: 3, year: 1900 });
  });
});
