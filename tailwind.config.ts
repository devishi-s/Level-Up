import type { Config } from "tailwindcss";

const config: Config = {
  theme: {
    extend: {
      colors: {
        sky: "var(--sky)",
        frost: "var(--frost)",
        ice: "var(--ice)",
        mist: "var(--mist)",
        cream: "var(--cream)",
        taupe: "var(--taupe)",
        muted: "var(--muted)",
        ink: "var(--ink)",
        alert: "var(--alert)",
        wine: "var(--wine)",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 3px rgb(255 255 255 / 0.95), 0 0 16px rgb(255 255 255 / 1), 0 0 28px rgb(111 101 92 / 0.28)",
      },
    },
  },
};

export default config;
