/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        noir: '#050505', carbon: '#111111', paper: '#F3F1EC',
        gold: { DEFAULT: '#D4A017', hi: '#FFD326', pale: '#FFF1A6', deep: '#8C6100' },
        mute: '#858585',
      },
      fontFamily: {
        sans: ['"Geist Variable"', '"Inter Tight Variable"', 'Helvetica Neue', 'Arial', 'sans-serif'],
        tight: ['"Inter Tight Variable"', '"Geist Variable"', 'Helvetica Neue', 'sans-serif'],
      },
      maxWidth: { site: '1440px' },
    },
  },
  plugins: [],
}
