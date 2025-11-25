/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        'xs': '375px', // Extra small devices
        'tv': '1920px', // Smart TV breakpoint
        '4xl': '2560px', // Large Smart TV / 4K displays
      },
    },
  },
  plugins: [],
}

