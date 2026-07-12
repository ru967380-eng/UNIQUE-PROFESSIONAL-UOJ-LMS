/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0f766e",
        campus: {
          emerald: "#0f766e",
          blue: "#2563eb",
          gold: "#f59e0b",
          rose: "#e11d48",
          ink: "#102033",
          mist: "#eefdf8",
        },
      },
      boxShadow: {
        glow: "0 22px 70px rgba(15, 118, 110, 0.18)",
      },
    },
  },
  plugins: [],
};
