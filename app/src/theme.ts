/**
 * App-wide visual themes. Colors live as CSS variables in index.css
 * (`:root` = classic, `:root[data-theme='...']` = overrides); Tailwind tokens
 * in tailwind.config.js read those variables, so switching a theme is just
 * stamping `data-theme` on <html>.
 */
export type ThemeId = 'classic' | 'islamic';

export const THEMES: Array<{ id: ThemeId; label: string; hint: string }> = [
  { id: 'classic', label: 'Классическое', hint: 'бумага, синий акцент' },
  { id: 'islamic', label: 'Мусульманское', hint: 'изумруд, золото, орнамент' },
];

const STORAGE_KEY = 'gentree-theme';

export function loadTheme(): ThemeId {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'islamic' ? 'islamic' : 'classic';
  } catch {
    return 'classic';
  }
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode etc.) — theme just won't persist.
  }
}
