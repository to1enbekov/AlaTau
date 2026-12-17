/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(['primary','danger','warning','info','yellow','bg','card','text'].map(k=>[k,'var(--color-'+k+')'])),
      fontFamily: {
        sans: ['var(--font)'],
      }
    }
  },
  plugins: [],
}
