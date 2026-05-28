import { marked } from 'marked';
import type { Persona } from '../types';
import { replaceMentionsWithLinks } from './mentions';

marked.setOptions({ breaks: true, gfm: true });

export function renderMarkdown(body: string, personas: Record<string, Persona>): string {
  const withLinks = replaceMentionsWithLinks(body, personas);
  return marked.parse(withLinks, { async: false }) as string;
}
