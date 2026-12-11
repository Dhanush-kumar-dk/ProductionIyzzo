/**
 * Yearnit design tokens as a Tailwind preset.
 *
 * Add to tailwind.config.js:
 *   presets: [require("./tailwind.brand.cjs")],
 * (for an ESM config: `import brand from "./tailwind.brand.cjs"` then `presets: [brand]`)
 *
 * Colours come from the real logo (src/assets/yearnit_logo.png):
 *   navy background  -> ink-950  #050A24
 *   violet bag       -> brand-500 #8D49E7
 *   gold spark       -> amber-400 (Tailwind default)
 * Change a value here and every component follows.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F5F1FF",
          100: "#EDE5FF",
          200: "#DCCBFF",
          300: "#C3A4FF",
          400: "#A576FA",
          500: "#8D49E7",
          600: "#7A32D6",
          700: "#6624B5",
          800: "#531F91",
          900: "#431B73",
          950: "#2A0E4D",
        },
        ink: {
          50: "#F4F6FB",
          100: "#E6EAF4",
          200: "#C9D0E4",
          300: "#9AA5C4",
          400: "#6B78A0",
          500: "#4A5680",
          600: "#364066",
          700: "#262F52",
          800: "#161D3D",
          900: "#0B1033",
          950: "#050A24",
        },
        // Amazon's own button colours, used only on "Check price on Amazon"
        amazon: { DEFAULT: "#FFD814", hover: "#F7CA00", active: "#F2BC00", border: "#FCD200" },
        surface: "#F7F8FB",
      },
      fontFamily: {
        poppins: ['"Poppins"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      screens: {
        xs: "420px",
      },
      boxShadow: {
        "2xs": "0 1px 1px rgb(11 16 51 / 0.04)",
        xs: "0 1px 2px rgb(11 16 51 / 0.06)",
        card: "0 1px 2px rgb(11 16 51 / 0.04), 0 4px 16px -4px rgb(11 16 51 / 0.08)",
        "card-hover": "0 2px 4px rgb(11 16 51 / 0.05), 0 16px 32px -8px rgb(11 16 51 / 0.16)",
        glow: "0 8px 24px -6px rgb(141 73 231 / 0.45)",
      },
      keyframes: {
        "scale-in": { from: { opacity: "0", transform: "scale(0.96)" }, to: { opacity: "1", transform: "scale(1)" } },
        "slide-in": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "slide-in-left": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(0)" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "heart-pop": { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.3)" }, "100%": { transform: "scale(1)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        "scale-in": "scale-in 180ms cubic-bezier(0.22,1,0.36,1)",
        "slide-in": "slide-in 260ms cubic-bezier(0.22,1,0.36,1)",
        "slide-in-left": "slide-in-left 260ms cubic-bezier(0.22,1,0.36,1)",
        "slide-up": "slide-up 260ms cubic-bezier(0.22,1,0.36,1)",
        "heart-pop": "heart-pop 320ms ease-out",
        shimmer: "shimmer 1.4s infinite",
      },
    },
  },
};
