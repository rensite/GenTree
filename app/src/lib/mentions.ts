import type { Persona } from '../types';

const MENTION_RE = /@([A-Za-zА-Яа-яЁё][\wА-Яа-яЁё-]*(?:\s[A-Za-zА-Яа-яЁё][\wА-Яа-яЁё-]*)?)/g;

const displayName = (p: Persona) =>
  `${p.firstName}${p.lastName ? ' ' + p.lastName : ''}`.trim();

export function buildNameIndex(personas: Record<string, Persona>): Map<string, string> {
  const idx = new Map<string, string>();
  for (const p of Object.values(personas)) {
    idx.set(displayName(p).toLowerCase(), p.id);
    if (p.firstName) idx.set(p.firstName.toLowerCase(), p.id);
  }
  return idx;
}

export function extractMentionedPersonaIds(
  body: string,
  personas: Record<string, Persona>
): string[] {
  const index = buildNameIndex(personas);
  const ids = new Set<string>();
  for (const m of body.matchAll(MENTION_RE)) {
    const name = m[1].toLowerCase();
    const id = index.get(name);
    if (id) ids.add(id);
  }
  return [...ids];
}

export function replaceMentionsWithLinks(
  body: string,
  personas: Record<string, Persona>
): string {
  const index = buildNameIndex(personas);
  return body.replace(MENTION_RE, (full, name: string) => {
    const id = index.get(name.toLowerCase());
    if (!id) return full;
    return `[@${name}](#persona-${id})`;
  });
}
