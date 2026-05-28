import { describe, expect, it } from 'vitest';
import { formatYears, formatPartial, initials } from './date';

describe('formatYears', () => {
  it('renders both years when present', () => {
    expect(formatYears({ birthDate: { year: 1900 }, deathDate: { year: 1980 } })).toBe('1900–1980');
  });

  it('renders open-ended dash for living person (default)', () => {
    expect(formatYears({ birthDate: { year: 1990 } })).toBe('1990–');
  });

  it('renders trailing ? for explicitly deceased without death year', () => {
    expect(formatYears({ birthDate: { year: 1700 }, isLiving: false })).toBe('1700–?');
  });

  it('renders ? for missing birth year', () => {
    expect(formatYears({ deathDate: { year: 1900 } })).toBe('?–1900');
  });

  it('renders ?– when nothing known', () => {
    expect(formatYears({})).toBe('?–');
  });
});

describe('formatPartial', () => {
  it('renders an empty string when undefined', () => {
    expect(formatPartial(undefined)).toBe('');
  });

  it('renders a full d-m-y date', () => {
    expect(formatPartial({ year: 1905, month: 3, day: 17 })).toBe('17 мар 1905');
  });

  it('prefixes qualifier abbreviations', () => {
    expect(formatPartial({ qualifier: 'about', year: 1850 })).toBe('ок. 1850');
    expect(formatPartial({ qualifier: 'before', year: 1850 })).toBe('до 1850');
    expect(formatPartial({ qualifier: 'after', year: 1850 })).toBe('после 1850');
  });

  it('treats `approximate` flag as `ок.`', () => {
    expect(formatPartial({ approximate: true, year: 1850 })).toBe('ок. 1850');
  });

  it('renders between range with endYear', () => {
    expect(formatPartial({ qualifier: 'between', year: 1900, endYear: 1910 })).toBe('1900 – 1910');
  });

  it('handles month-only', () => {
    expect(formatPartial({ month: 12 })).toBe('дек');
  });
});

describe('initials', () => {
  it('combines two initials and uppercases', () => {
    expect(initials('Иван', 'Петров')).toBe('ИП');
  });

  it('returns single-initial when only first name', () => {
    expect(initials('Иван')).toBe('И');
  });

  it('returns ? for fully empty input', () => {
    expect(initials('', '')).toBe('?');
  });

  it('survives missing first letter gracefully', () => {
    // Guards against odd input rather than throwing.
    expect(initials(undefined as unknown as string)).toBe('?');
  });
});
