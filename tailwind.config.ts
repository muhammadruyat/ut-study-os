import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'media',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#1E3A8A', light: '#2B4FB0' },
        status: { DEFAULT: '#D97706' },
      },
    },
  },
  plugins: [],
};

export default config;
