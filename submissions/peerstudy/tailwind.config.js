/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Milano Red - Italian racing & luxury crimson red
        milano: {
          50: '#fef2f2',
          100: '#ffe1e1',
          200: '#ffc7c7',
          300: '#ffa2a2',
          400: '#f87171',
          500: '#e02424',
          600: '#c8102e', // Canonical Milano Red
          700: '#a80c24',
          800: '#8a091d',
          900: '#720b1b',
          950: '#41050e',
        },
        // Lemon Chiffon - Delicate, warm buttery lemon pastel
        chiffon: {
          50: '#fffef5',
          100: '#fffde7',
          200: '#fffacd', // Canonical Lemon Chiffon
          300: '#fef08a',
          400: '#fde047',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
          950: '#422006',
        },
        // Brand alias maps to Milano Red for global harmony
        brand: {
          50: '#fef2f2',
          100: '#ffe1e1',
          200: '#ffc7c7',
          300: '#ffa2a2',
          400: '#f87171',
          500: '#e02424',
          600: '#c8102e',
          700: '#a80c24',
          800: '#8a091d',
          900: '#720b1b',
          950: '#41050e',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace'],
      },
      boxShadow: {
        'milano': '0 10px 25px -5px rgba(200, 16, 46, 0.25), 0 8px 10px -6px rgba(200, 16, 46, 0.2)',
        'milano-lg': '0 20px 35px -10px rgba(200, 16, 46, 0.35)',
        'chiffon': '0 10px 25px -5px rgba(255, 250, 205, 0.5)',
      }
    },
  },
  plugins: [],
}
