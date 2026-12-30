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
        bg: {
          primary: "#080B14",
          secondary: "#111827",
          card: "#182235",
          elevated: "#1E2B42",
        },
        accent: {
          DEFAULT: "#F84464",
          hover: "#FF6B81",
          soft: "rgba(248, 68, 100, 0.14)",
        },
        text: {
          primary: "#FFFFFF",
          secondary: "#A0AEC0",
          muted: "#64748B",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        error: "#EF4444",
      },
      fontFamily: {
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        cinema: "0 24px 60px -16px rgba(0, 0, 0, 0.85)",
        glow: "0 0 36px rgba(248, 68, 100, 0.35)",
        "glow-soft": "0 0 24px rgba(248, 68, 100, 0.18)",
        "screen-glow": "0 18px 80px rgba(248, 68, 100, 0.32), 0 8px 40px rgba(96, 165, 250, 0.25)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        shimmer: "shimmer 2.2s linear infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-glow": "pulseGlow 3.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
