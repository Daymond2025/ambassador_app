import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        orange: {
          DEFAULT: '#EC5B13',
          dark: '#C94A0C',
          soft: '#FDEDE2',
          border: '#F5C9AC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fade: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'none' },
        },
        up: {
          from: { transform: 'translateY(48px)', opacity: '0' },
          to: { transform: 'none', opacity: '1' },
        },
        pulseDot: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(236,91,19,.35)' },
          '50%': { boxShadow: '0 0 0 7px rgba(236,91,19,0)' },
        },
      },
      animation: {
        fade: 'fade 0.18s ease',
        'sheet-up': 'up 0.26s cubic-bezier(.2,.9,.3,1)',
        'pulse-dot': 'pulseDot 1.6s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
