/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        botrix: {
          cyan: '#00D4FF',
          blue: '#2563EB',
          purple: '#A855F7',
          violet: '#7C3AED',
          magenta: '#C026D3',
          navy: '#060B1A',
          surface: '#0D152B',
          card: '#111C38',
        },
      },
      fontFamily: {
        arabic: ['Cairo', 'system-ui', 'sans-serif'],
        latin: ['Plus Jakarta Sans', 'Space Grotesk', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 30px -5px rgba(0, 212, 255, 0.35), 0 0 20px -5px rgba(168, 85, 247, 0.25)',
        'glow-sm': '0 0 18px -4px rgba(0, 212, 255, 0.35)',
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
