/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        cocoa: {
          DEFAULT: '#3d2211',
          700: '#6b3f1c',
          600: '#7a4a28',
          500: '#8b6a52',
          400: '#a89080',
          300: '#cdbba9',
          200: '#e6d8c9',
          100: '#f1e6da',
          50: '#faf6f1',
        },
        sand: '#efe3d6',
        rust: '#a8381c',
        leaf: '#16a34a',
      },
      boxShadow: {
        card: '0 6px 20px -8px rgba(61,34,17,.22)',
        pop: '0 10px 30px -8px rgba(61,34,17,.35)',
      },
      keyframes: {
        toastIn: {
          '0%': { opacity: '0', transform: 'translate(-50%,-10px)' },
          '100%': { opacity: '1', transform: 'translate(-50%,0)' },
        },
      },
      animation: {
        toastIn: 'toastIn .22s ease-out',
      },
    },
  },
  plugins: [],
};
