/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
      colors: {
        dosman: {
          navy: '#16163f',
          dropdown: '#0C2B33',
          cyan: '#06E0F3',
          blue: '#058fd3',
          teal: '#02d3c9',
          mint: '#4DD7BD',
          gold: '#d3b574',
          surface: '#f4f4f4',
        },
      },
    },
  },
  plugins: [],
};
