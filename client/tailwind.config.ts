const config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Plus Jakarta Sans", "system-ui", "sans-serif"],
        display: ["Instrument Serif", "serif"],
        mono: ["JetBrains Mono", "Geist Mono", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#09090B",
        surface: "#111115",
        hover: "#18181F",
        border: "#27272A",
        accent: "#7C3AED",
        accentHover: "#8B5CF6",
        accentSubtle: "rgba(124, 58, 237, 0.12)",
        textPrimary: "#FAFAFA",
        textSecondary: "#A1A1AA",
        textMuted: "#71717A",
        ink: "#0A0A0A",
        paper: "#F5F3EF",
        violet: "#A78BFA",
        hairlineDark: "rgba(255,255,255,0.12)",
        hairlineLight: "rgba(0,0,0,0.12)",
        muted: "#64748b",
      },
      fontSize: {
        "display-xl": ["clamp(3rem, 7vw, 7rem)", { lineHeight: "0.95", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(2.5rem, 5vw, 5rem)", { lineHeight: "0.95", letterSpacing: "-0.03em" }],
        "display-md": ["clamp(2rem, 4vw, 4rem)", { lineHeight: "1", letterSpacing: "-0.03em" }],
      },
    },
    plugins: [],
  },
};

export default config;
