/** @type {import('tailwindcss').Config} */

// All color tokens resolve to the CSS variables defined in src/index.css, so
// the `data-theme` attribute on <html> switches the whole palette (see src/theme.ts).
const v = (name) => `rgb(var(${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('--c-bg'),
        panel: v('--c-panel'),
        ink: v('--c-ink'),
        muted: v('--c-muted'),
        line: v('--c-line'),
        accent: { DEFAULT: v('--c-accent'), soft: v('--c-accent-soft') },
        marriage: v('--c-marriage'),
        danger: v('--c-danger'),
        tagBg: v('--c-tag-bg'),
        tagInk: v('--c-tag-ink'),
      },
      borderRadius: { card: '12px', node: '14px' },
      boxShadow: {
        soft: '0 1px 2px rgba(20,20,30,.04), 0 6px 24px rgba(20,20,30,.06)',
        panel: '-8px 0 24px rgba(20,20,30,.05)',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
