import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Brand: voltage steel + signal amber
        steel: {
          50: "#f3f5f8",
          100: "#e4e9f0",
          200: "#c6d0de",
          300: "#9caebf",
          400: "#6c839c",
          500: "#4d6580",
          600: "#3c5069",
          700: "#334156",
          800: "#2c3849",
          900: "#0e1622",
          950: "#080d15",
        },
        signal: {
          DEFAULT: "#ffb300",
          400: "#ffc23d",
          500: "#ffb300",
          600: "#e69800",
          // Text shades: 700 is 4.9:1 and 800 7:1 on white and on the light
          // amber backgrounds (WCAG AA needs 4.5:1 for small text; the old
          // #b87500 was 3.7:1). 600 and lighter are for fills and icons only.
          700: "#9a6200",
          800: "#7a4f00",
        },
        // WhatsApp buttons. The brand green #25D366 gave white text 2:1;
        // a deeper green keeps the cue with 5:1 (hover 7:1).
        whatsapp: {
          DEFAULT: "#15803d",
          hover: "#166534",
        },
      },
      fontFamily: {
        sans: ["var(--font-tenge)", "var(--font-sans)", "system-ui", "sans-serif"],
        display: [
          "var(--font-tenge)",
          "var(--font-display)",
          "var(--font-sans)",
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        current: {
          "0%,100%": { opacity: "0.15" },
          "50%": { opacity: "0.5" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        current: "current 3s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
export default config;
