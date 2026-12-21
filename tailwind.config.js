/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: { 50: "#ecfdf5", 500: "#059669", 600: "#047857", 700: "#065f46", 900: "#064e3b" },
        ink: { 950: "#0b1220", 900: "#111827", 800: "#1f2937" },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
