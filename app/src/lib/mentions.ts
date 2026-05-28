import type { Persona } from '../types';

// Capture either "First Last" (two name-like tokens) or "First". The two-word
// branch is preferred; if it doesn't resolve, the caller falls back to the
// first token alone.
const MENTION_RE = /@([A-Za-zА-Яа-яЁё][\wА-Яа-яЁё-]*)(?:\s([A-Za-zА-Яа-яЁё][\wА-Яа-яЁё-]*))?/g;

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

/**
 * Resolve a mention match against the index.
 * Returns the matched persona id and the substring length that was consumed
 * (so the caller knows whether the second word was part of the mention).
 */
function resolveMention(
  first: string,
  second: string | undefined,
  index: Map<string, string>
): { id: string; consumed: string } | null {
  if (second) {
    const both = `${first} ${second}`.toLowerCase();
    const id = index.get(both);
    if (id) return { id, consumed: `${first} ${second}` };
  }
  const id = index.get(first.toLowerCase());
  if (id) return { id, consumed: first };
  return null;
}

export function extractMentionedPersonaIds(
  body: string,
  personas: Record<string, Persona>
): string[] {
  const index = buildNameIndex(personas);
  const ids = new Set<string>();
  for (const m of body.matchAll(MENTION_RE)) {
    const resolved = resolveMention(m[1], m[2], index);
    if (resolved) ids.add(resolved.id);
  }
  return [...ids];
}

export function replaceMentionsWithLinks(
  body: string,
  personas: Record<string, Persona>
): string {
  const index = buildNameIndex(personas);
  return body.replace(MENTION_RE, (full, first: string, second: string | undefined) => {
    const resolved = resolveMention(first, second, index);
    if (!resolved) return full;
    const trailing = full.slice(resolved.consumed.length + 1); // +1 for the @
    return `[@${resolved.consumed}](#persona-${resolved.id})${trailing}`;
  });
}
