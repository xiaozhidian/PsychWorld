/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2c5282',
          light: '#4299e1',
          dark: '#1a365d',
        },
        secondary: {
          DEFAULT: '#ed8936',
          light: '#f6ad55',
        },
        'bg-warm': '#fffaf0',
        'bg-cream': '#fdf6e3',
        'text-main': '#2d3748',
        'text-muted': '#718096',
        'border-light': '#e2e8f0',
      },
    },
  },
  plugins: [],
}
