/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f2f8f5',
          100: '#e1eff5',
          200: '#c5dfd4',
          300: '#9bcaaf',
          400: '#6cae85',
          500: '#4c9267',
          600: '#3a7652',
          700: '#305f43',
          800: '#274c37',
          900: '#203f2f',
          950: '#11231a',
        },
      },
    },
  },
  plugins: [],
}
