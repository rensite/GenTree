import type { PartialDate } from '../types';

export type DateQualifier = '' | 'about' | 'before' | 'after' | 'between';

/** Raw string form of a PartialDate, as edited by the input fields. */
export type PartialDateFields = {
  year: string;
  month: string; // '' or '1'..'12'
  day: string; // '' or '1'..'31'
  qualifier: DateQualifier;
  endYear: string; // only meaningful when qualifier === 'between'
};

const EMPTY: PartialDateFields = {
  year: '',
  month: '',
  day: '',
  qualifier: '',
  endYear: '',
};

function intOrUndef(s: string): number | undefined {
  if (s.trim() === '') return undefined;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) ? n : undefined;
}

function clamp(n: number | undefined, min: number, max: number): number | undefined {
  if (n == null) return undefined;
  return Math.min(max, Math.max(min, n));
}

/** Expand a stored PartialDate into editable string fields. */
export function toFields(d?: PartialDate): PartialDateFields {
  if (!d) return { ...EMPTY };
  return {
    year: d.year != null ? String(d.year) : '',
    month: d.month != null ? String(d.month) : '',
    day: d.day != null ? String(d.day) : '',
    // A legacy `approximate` flag (no qualifier) is shown as "about".
    qualifier: d.qualifier ?? (d.approximate ? 'about' : ''),
    endYear: d.endYear != null ? String(d.endYear) : '',
  };
}

/**
 * Collapse editable fields back into a PartialDate, or undefined when there is
 * no year (a date with no year carries no information). month/day/endYear are
 * dropped when not applicable so the result never holds orphaned parts.
 */
export function fromFields(f: PartialDateFields): PartialDate | undefined {
  const year = intOrUndef(f.year);
  if (year == null) return undefined;

  const month = clamp(intOrUndef(f.month), 1, 12);
  const day = month != null ? clamp(intOrUndef(f.day), 1, 31) : undefined;
  const qualifier = f.qualifier || undefined;
  const endYear = qualifier === 'between' ? intOrUndef(f.endYear) : undefined;

  const d: PartialDate = { year };
  if (month != null) d.month = month;
  if (day != null) d.day = day;
  if (qualifier) d.qualifier = qualifier;
  if (endYear != null) d.endYear = endYear;
  return d;
}
