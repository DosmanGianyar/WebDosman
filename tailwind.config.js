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
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        display: ['"Cinzel Variable"', 'Georgia', 'serif'],
        bali: ['"Vimala"', 'serif'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      },
      backdropBlur: {
        xs: '2px',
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
        brand: {
          blue: '#0192DC',
          'blue-light': '#38B6F0',
          'blue-dark': '#015F91',
          gold: '#F5C404',
          'gold-light': '#FFE066',
          'gold-dark': '#C99A00',
          'gold-text': '#8A6500',
          red: '#D9251D',
          ink: '#04121F',
          night: '#061A2E',
          deep: '#0A2A47',
        },
      },
      keyframes: {
        aurora: {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '50%': { transform: 'translate(4%,-6%) scale(1.15)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%,100%': { opacity: '0.45' },
          '50%': { opacity: '0.85' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        aurora: 'aurora 18s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
        glow: 'glow 4s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
        'fade-up': 'fade-up 0.9s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};
