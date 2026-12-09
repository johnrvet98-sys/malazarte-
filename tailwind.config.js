/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: {
          200: '#FBEAB0',
          300: '#F5D77A',
          400: '#E9C24A',
          500: '#D4AF37',
          600: '#B8922A',
          700: '#8C6D1F',
        },
        ink: {
          950: '#070707',
          900: '#0D0D0D',
          850: '#131313',
          800: '#1A1A1A',
          700: '#242424',
          600: '#303030',
          500: '#4A4A4A',
          400: '#7A7A7A',
          300: '#A3A3A3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(212,175,55,.35), 0 8px 30px -12px rgba(212,175,55,.45)',
      },
      keyframes: {
        up: { from: { transform: 'translateY(16px)', opacity: 0 }, to: { transform: 'none', opacity: 1 } },
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
      },
      animation: { up: 'up .22s ease-out', fade: 'fade .18s ease-out' },
    },
  },
  plugins: [],
}
