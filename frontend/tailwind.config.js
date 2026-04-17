/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1A1A1A",
        parchment: "#F7F1E3",
        ember: "#C4622D",
        olive: "#67704B",
        gold: "#C8A54B"
      },
      boxShadow: {
        card: "0 24px 48px rgba(26, 26, 26, 0.12)"
      }
    }
  },
  plugins: []
};

