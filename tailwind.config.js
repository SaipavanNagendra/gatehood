/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dae5ff',
          200: '#bdd0ff',
          300: '#90b1ff',
          400: '#5b86ff',
          500: '#345cf7',
          600: '#1f3ded',
          700: '#182dd6',
          800: '#1a28ad',
          900: '#1c2a88',
        },
      },
    },
  },
  plugins: [],
}
