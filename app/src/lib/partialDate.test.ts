import { describe, expect, it } from 'vitest';
import { fromFields, toFields } from './partialDate';
import type { PartialDate } from '../types';

describe('partialDate fields', () => {
  it('returns undefined when there is no year', () => {
    expect(fromFields({ year: '', month: '5', day: '3', qualifier: 'about', endYear: '' })).toBeUndefined();
  });

  it('keeps a year-only date (no month/day invented)', () => {
    expect(fromFields({ year: '1850', month: '', day: '', qualifier: '', endYear: '' })).toEqual({
      year: 1850,
    });
  });

  it('drops the day when no month is given', () => {
    expect(fromFields({ year: '1850', month: '', day: '14', qualifier: '', endYear: '' })).toEqual({
      year: 1850,
    });
  });

  it('preserves an approximate qualifier', () => {
    expect(fromFields({ year: '1850', month: '', day: '', qualifier: 'about', endYear: '' })).toEqual({
      year: 1850,
      qualifier: 'about',
    });
  });

  it('keeps endYear only for the between qualifier', () => {
    expect(
      fromFields({ year: '1850', month: '', day: '', qualifier: 'between', endYear: '1855' })
    ).toEqual({ year: 1850, qualifier: 'between', endYear: 1855 });
    // endYear ignored when qualifier is not "between"
    expect(
      fromFields({ year: '1850', month: '', day: '', qualifier: 'before', endYear: '1855' })
    ).toEqual({ year: 1850, qualifier: 'before' });
  });

  it('clamps out-of-range month and day', () => {
    expect(
      fromFields({ year: '1850', month: '13', day: '99', qualifier: '', endYear: '' })
    ).toEqual({ year: 1850, month: 12, day: 31 });
  });

  it('round-trips a full partial date through fields', () => {
    const d: PartialDate = { year: 1900, month: 6, day: 15, qualifier: 'about' };
    expect(fromFields(toFields(d))).toEqual(d);
  });

  it('maps a legacy approximate flag onto the about qualifier', () => {
    expect(toFields({ year: 1900, approximate: true }).qualifier).toBe('about');
  });

  it('toFields of undefined is all-empty', () => {
    expect(toFields(undefined)).toEqual({
      year: '',
      month: '',
      day: '',
      qualifier: '',
      endYear: '',
    });
  });
});
