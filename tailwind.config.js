/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#0B1220',
        panel: '#121A2B',
        card: '#182338',
        line: '#243049',
        mist: '#94A3B8',
        snow: '#F8FAFC',
        mint: '#34D399',
        coral: '#FB7185',
        amber: '#FBBF24',
        sky: '#38BDF8',
      },
    },
  },
  plugins: [],
};
