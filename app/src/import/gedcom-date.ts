import type { PartialDate } from '../types';

const MONTHS: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};

const DAY_RE = /^\d{1,2}$/;
const YEAR_RE = /^\d{3,4}$/;

function parseDmy(parts: string[]): Pick<PartialDate, 'day' | 'month' | 'year'> | null {
  let day: number | undefined;
  let month: number | undefined;
  let year: number | undefined;
  for (const raw of parts) {
    const tok = raw.toUpperCase();
    if (MONTHS[tok] !== undefined) month = MONTHS[tok];
    else if (DAY_RE.test(tok) && day === undefined && Number(tok) <= 31) day = Number(tok);
    else if (YEAR_RE.test(tok)) year = Number(tok);
  }
  if (!day && !month && !year) return null;
  return { day, month, year };
}

export function parseGedcomDate(raw: string | undefined | null): PartialDate | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const tokens = trimmed.split(/\s+/);
  const head = tokens[0].toUpperCase();

  if (head === 'BEF' || head === 'BEFORE') {
    const d = parseDmy(tokens.slice(1));
    return d ? { ...d, qualifier: 'before' } : undefined;
  }
  if (head === 'AFT' || head === 'AFTER') {
    const d = parseDmy(tokens.slice(1));
    return d ? { ...d, qualifier: 'after' } : undefined;
  }
  if (head === 'ABT' || head === 'ABOUT' || head === 'CIRCA' || head === 'EST' || head === 'CAL') {
    const d = parseDmy(tokens.slice(1));
    return d ? { ...d, qualifier: 'about', approximate: true } : undefined;
  }
  if (head === 'BET' || head === 'BETWEEN') {
    const andIdx = tokens.findIndex((t) => t.toUpperCase() === 'AND');
    if (andIdx > 0) {
      const left = parseDmy(tokens.slice(1, andIdx));
      const right = parseDmy(tokens.slice(andIdx + 1));
      if (left) {
        return {
          ...left,
          qualifier: 'between',
          endYear: right?.year,
        };
      }
    }
    return undefined;
  }
  if (head === 'FROM') {
    const toIdx = tokens.findIndex((t) => t.toUpperCase() === 'TO');
    const left = parseDmy(tokens.slice(1, toIdx === -1 ? undefined : toIdx));
    const right = toIdx > 0 ? parseDmy(tokens.slice(toIdx + 1)) : null;
    if (left) {
      return {
        ...left,
        qualifier: 'between',
        endYear: right?.year,
      };
    }
    return undefined;
  }

  return parseDmy(tokens) ?? undefined;
}
