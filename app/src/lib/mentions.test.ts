import { describe, expect, it } from 'vitest';
import { buildNameIndex, extractMentionedPersonaIds, replaceMentionsWithLinks } from './mentions';
import { asMap, makePersona } from '../test/factories';

const personas = asMap([
  makePersona({ id: 'p1', firstName: 'Иван', lastName: 'Петров' }),
  makePersona({ id: 'p2', firstName: 'Мария' }),
  makePersona({ id: 'p3', firstName: 'John', lastName: 'Doe' }),
]);

describe('buildNameIndex', () => {
  it('indexes full name and first-name only, case-insensitively', () => {
    const idx = buildNameIndex(personas);
    expect(idx.get('иван петров')).toBe('p1');
    expect(idx.get('иван')).toBe('p1');
    expect(idx.get('john doe')).toBe('p3');
    expect(idx.get('john')).toBe('p3');
  });
});

describe('extractMentionedPersonaIds', () => {
  it('extracts a single mention by first name', () => {
    expect(extractMentionedPersonaIds('Привет @Иван!', personas)).toEqual(['p1']);
  });

  it('extracts a multi-word mention by full name', () => {
    expect(extractMentionedPersonaIds('Спросите у @Иван Петров', personas)).toEqual(['p1']);
  });

  it('deduplicates the same persona mentioned twice', () => {
    expect(extractMentionedPersonaIds('@Мария и снова @Мария', personas)).toEqual(['p2']);
  });

  it('ignores unknown @handles', () => {
    expect(extractMentionedPersonaIds('@Незнакомец зашёл', personas)).toEqual([]);
  });

  it('returns empty array when there are no mentions', () => {
    expect(extractMentionedPersonaIds('Просто текст без упоминаний', personas)).toEqual([]);
  });
});

describe('replaceMentionsWithLinks', () => {
  it('rewrites known mentions as markdown links', () => {
    expect(replaceMentionsWithLinks('@Иван здесь', personas)).toBe('[@Иван](#persona-p1) здесь');
  });

  it('leaves unknown mentions untouched', () => {
    expect(replaceMentionsWithLinks('@Никто здесь', personas)).toBe('@Никто здесь');
  });

  it('rewrites multiple mentions independently', () => {
    expect(replaceMentionsWithLinks('@Иван и @Мария', personas)).toBe(
      '[@Иван](#persona-p1) и [@Мария](#persona-p2)'
    );
  });
});
