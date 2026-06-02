import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 차분하고 안정감 있는 회복 톤 팔레트
        calm: {
          50: "#f3f6fb",
          100: "#e6edf6",
          200: "#c7d8ec",
          300: "#9bbade",
          400: "#6894cb",
          500: "#4574b6",
          600: "#345a99",
          700: "#2c497c",
          800: "#283f67",
          900: "#253657",
        },
        // 위기/긴급 강조 색
        crisis: {
          50: "#fef2f2",
          100: "#fee2e2",
          500: "#ef4444",
          600: "#dc2626",
          700: "#b91c1c",
        },
      },
    },
  },
  plugins: [],
};

export default config;
