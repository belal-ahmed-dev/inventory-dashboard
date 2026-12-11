/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#ffffff",
        canvas: "#f4f6f9",
        ink: { DEFAULT: "#1c2431", soft: "#64748b" },
        line: "#e2e8f0",
        brand: { 50: "#eef2fb", 100: "#dde5f7", 500: "#3d5c9e", 600: "#2f4b8f", 700: "#263d75" },
        ok: { 50: "#e3f4ec", 600: "#1c7c54" },
        warn: { 50: "#fbf0e0", 600: "#a8641b" },
        bad: { 50: "#fbe9e8", 600: "#b3261e" }
      },
      fontFamily: {
        sans: ["Cairo", "Segoe UI", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
