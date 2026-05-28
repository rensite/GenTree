/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#faf7f2',
        panel: '#ffffff',
        ink: '#1f2330',
        muted: '#6b7280',
        line: '#e5e2dc',
        accent: { DEFAULT: '#2b6cb0', soft: '#e8f0fa' },
        marriage: '#c0504d',
        danger: '#b91c1c',
        tagBg: '#f3eee5',
        tagInk: '#6b5b3a',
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
