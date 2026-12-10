import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        netflix: {
          red: "#E50914",
          hover: "#F40612",
          dark: "#99070E",
          black: "#141414",
          card: "#181818",
          cardHover: "#222222",
          border: "#2A2A2A",
        },
        x: {
          black: "#000000",
          dark: "#0F1419",
          gray: "#71767B",
          border: "#2F3336",
          hover: "#181818",
        },
      },
    },
  },
  plugins: [],
};
export default config;
