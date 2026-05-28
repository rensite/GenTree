import type { PartialDate } from '../types';

export function formatYears(p: { birthDate?: PartialDate; deathDate?: PartialDate; isLiving?: boolean }) {
  const b = p.birthDate?.year ? String(p.birthDate.year) : '?';
  if (p.deathDate?.year) return `${b}–${p.deathDate.year}`;
  if (p.isLiving === false) return `${b}–?`;
  return `${b}–`;
}

export function formatPartial(d?: PartialDate): string {
  if (!d) return '';
  const parts: string[] = [];
  if (d.qualifier === 'about' || d.approximate) parts.push('ок.');
  if (d.qualifier === 'before') parts.push('до');
  if (d.qualifier === 'after') parts.push('после');
  if (d.day) parts.push(String(d.day));
  if (d.month) parts.push(['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.month - 1]);
  if (d.year) parts.push(String(d.year));
  if (d.qualifier === 'between' && d.endYear) parts.push(`– ${d.endYear}`);
  return parts.join(' ');
}

export function initials(firstName: string, lastName?: string): string {
  const a = firstName?.[0] ?? '';
  const b = lastName?.[0] ?? '';
  return (a + b).toUpperCase() || '?';
}
