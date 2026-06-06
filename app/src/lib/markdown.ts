import type { Persona } from '../types';
import { replaceMentionsWithLinks } from './mentions';

// Dynamic import — keeps `marked` (~50 kB) out of the initial bundle. It only
// loads the first time a story is rendered. The promise is cached so repeated
// renders reuse the same module instance and its configured options.
let markedPromise: Promise<typeof import('marked').marked> | null = null;
function getMarked() {
  if (!markedPromise) {
    markedPromise = import('marked').then((mod) => {
      mod.marked.setOptions({ breaks: true, gfm: true });
      return mod.marked;
    });
  }
  return markedPromise;
}

export async function renderMarkdown(
  body: string,
  personas: Record<string, Persona>
): Promise<string> {
  const withLinks = replaceMentionsWithLinks(body, personas);
  const marked = await getMarked();
  return marked.parse(withLinks, { async: false }) as string;
}
