// tailwind.config.js

const neutral = {
  50: '#faf7ee',
  100: '#f3eee1',
  200: '#e6dfcd',
  300: '#cfcab7',
  400: '#7d8678',
  500: '#66705f',
  600: '#4b594d',
  700: '#2c3f34',
  800: '#1e2d25',
  900: '#14201a',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // будем управлять через класс Telegram
  theme: {
    extend: {
      colors: {
        // Тёплый белый: панели выглядят кремовыми, а не больничными
        white: '#fffefa',
        // Листовой зелёный
        primary: {
          50: '#f0f9ec',
          100: '#dcf1d4',
          200: '#bbe3ae',
          300: '#91d083',
          400: '#63b95d',
          500: '#3fa24c',
          600: '#2f8a3f',
          700: '#266f35',
          800: '#21582d',
          900: '#1b4826',
          950: '#0c2814',
        },
        // Нейтральные: от сливок к тёмной хвое
        surface: neutral,
        gray: neutral,
        // Семантические
        success: '#2f8a3f',
        warning: '#f0ab24',
        danger: '#d9493e',
        info: '#2b7fc4',
      },
      borderRadius: {
        'lg': '0.875rem',
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(74,60,24,0.10)',
        'card': '0 2px 0 rgba(120,98,48,0.10), 0 10px 22px -12px rgba(74,60,24,0.28)',
        'card-hover': '0 3px 0 rgba(120,98,48,0.12), 0 14px 28px -12px rgba(74,60,24,0.34)',
        'elevated': '0 16px 44px -10px rgba(40,34,14,0.38)',
      },
      fontFamily: {
        sans: ['ui-rounded', 'SF Pro Rounded', 'Nunito', 'system-ui', '-apple-system', 'sans-serif'],
      },
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
      },
      animation: {
        'spin-slow': 'spin-slow 4s linear infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
      },
      keyframes: {
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.6 },
        },
        'fade-in': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        'slide-up': {
          from: { transform: 'translateY(10px)', opacity: 0 },
          to: { transform: 'translateY(0)', opacity: 1 },
        },
        'scale-in': {
          from: { transform: 'scale(0.95)', opacity: 0 },
          to: { transform: 'scale(1)', opacity: 1 },
        },
      },
    },
  },
  plugins: [],
}