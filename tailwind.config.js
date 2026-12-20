/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Фирменный тёмно-синий MADO: текст, кнопки, нижняя панель
        navy: {
          DEFAULT: '#1b2b5e',
          700: '#2a3c75',
          600: '#3d4f86',
          500: '#6b7594',
          400: '#98a0b8',
          300: '#c3c9da',
          200: '#dde2ee',
          100: '#eceff6',
          50: '#f5f7fb',
        },
        // Отметки «Фирменное» / «Новинка» на фото
        honey: '#e9a23b',
        rust: '#a8381c',
        leaf: '#16a34a',
      },
      boxShadow: {
        card: '0 6px 20px -10px rgba(27,43,94,.25)',
        pop: '0 12px 30px -10px rgba(27,43,94,.45)',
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
