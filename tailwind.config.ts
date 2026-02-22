import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f2efea",
        panel: "#ede8e1",
        card: "#f9f6f1",
        cardWhite: "#ffffff",
        stroke: "#ddd3c8",
        strokeLight: "#e8e0d6",
        accent: "#9a7047",
        accentMuted: "#ccb093",
        accentDark: "#7d5a3a",
        text: "#29231d",
        textMuted: "#6f655a",
        textLight: "#9b9088",
        success: "#5f9778",
        successBg: "#edf6f0",
        sidebarBg: "#4a3628",
        sidebarText: "#f0e8df",
        sidebarMuted: "#a39181",
        sidebarActive: "#5d4535",
        sidebarHover: "#55402f",
        stopBtn: "#c0573b",
      },
      borderRadius: {
        xl2: "1.25rem",
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
      boxShadow: {
        panel: "0 10px 30px rgba(45, 34, 20, 0.08)",
        card: "0 1px 3px rgba(45, 34, 20, 0.05)",
        cardHover: "0 4px 12px rgba(45, 34, 20, 0.1)",
        soft: "0 2px 8px rgba(45, 34, 20, 0.06)",
      },
      fontSize: {
        "2xs": ["0.65rem", { lineHeight: "1rem" }],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

export default config;
