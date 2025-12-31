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
        primary: {
          DEFAULT: "var(--primary)",
          dark: "var(--primary-dark)",
          light: "var(--primary-light)",
        },
        secondary: "var(--secondary)",
        accent: "var(--accent)",
        sidebar: {
          hover: "var(--sidebar-hover)",
          active: "var(--sidebar-active)",
        },
        content: {
          bg: "var(--content-bg)",
        },
      },
    },
  },
  plugins: [],
};
export default config;
