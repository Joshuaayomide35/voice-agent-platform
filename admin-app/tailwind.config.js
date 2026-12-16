import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} — shadcn/ui new-york, zinc base. See ../DESIGN.md */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"] },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        // Brand: DSS blue (from the DrivingSchoolSoftware.com logo). Primary actions, active navigation, focus, selection.
        brand: { 50: "#F0F5F9", 100: "#DBE7F0", 200: "#B2CCE0", 300: "#7AA7C8", 500: "#2E74A9", 600: "#005696", 700: "#00477B", 800: "#003963", 900: "#002948" },
        // DSS green (logo #46A73F), deepened to #388632 so it stays readable as text on white.
        dssgreen: { DEFAULT: "#46A73F", text: "#388632" },
        success: "#388632",
        danger: "#DC2626",
        warning: "#D97706",
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: { "accordion-down": "accordion-down 0.15s ease-out", "accordion-up": "accordion-up 0.15s ease-out" },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 0px)", sm: "calc(var(--radius) - 2px)" },
    },
  },
  plugins: [animate],
};
