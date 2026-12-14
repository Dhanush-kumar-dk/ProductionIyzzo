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
const WARM_NEUTRALS = {
  50: "#FAFAF8",
  100: "#F3F2EF",
  200: "#E6E3DE",
  300: "#CFCBC4",
  400: "#9C9890",
  500: "#7A766F",
  600: "#57544F",
  700: "#3A3834",
  800: "#262522",
  900: "#151413",
  950: "#0A0A0A",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        // Premium monochrome storefront palette (Shopify "Dawn/Prestige" feel):
        // near-black actions on white and warm off-white, thin warm-grey lines.
        // The old violet `brand` and navy `ink` scales now map to neutrals so
        // every page follows without touching each class.
        brand: {
          50: "#F7F7F6",
          100: "#EFEEEC",
          200: "#E2E0DC",
          300: "#C9C6C0",
          400: "#9C9890",
          500: "#1C1B19",
          600: "#111111",
          700: "#0A0A0A",
          800: "#0A0A0A",
          900: "#0A0A0A",
          950: "#000000",
        },
        ink: {
          50: "#F7F7F6",
          100: "#EFEEEC",
          200: "#E2E0DC",
          300: "#C9C6C0",
          400: "#8F8B84",
          500: "#6B6862",
          600: "#4F4C47",
          700: "#3A3834",
          800: "#262522",
          900: "#151413",
          950: "#0A0A0A",
        },
        // Cool Tailwind greys (slate/gray/zinc/neutral) used by older pages follow the same
        // warm neutrals as the storefront, so every page shares one palette.
        slate: WARM_NEUTRALS,
        gray: WARM_NEUTRALS,
        zinc: WARM_NEUTRALS,
        neutral: WARM_NEUTRALS,
        // Amazon's own button colours, used only on "Check price on Amazon"
        amazon: { DEFAULT: "#FFD814", hover: "#F7CA00", active: "#F2BC00", border: "#FCD200" },
        surface: "#FAFAF8",
        yn: {
          brand: "#111111",
          "brand-soft": "#3A3834",
          tint: "#F3F2EF", // soft warm tile behind icons/images
          action: "#111111", // primary buttons: black pill
          "action-hover": "#2E2D2A",
          "action-dark": "#F3F2EF", // accent text on dark surfaces
          ink: "#111111",
          muted: "#57544F",
          subtle: "#7A766F",
          page: "#FAFAF8",
          sunken: "#F3F2EF",
          inverse: "#111111",
          raised: "#1D1C1A",
          "inv-muted": "#CFCBC4",
          line: "#E6E3DE",
          control: "#B5B1AA",
          "line-inv": "#33312D",
          link: "#111111",
          success: "#0F7A4F",
          "success-bg": "#ECF6F0",
          star: "#111111",
          sale: "#B42318", // discount/sale text only
        },
      },      fontFamily: {
        // Kept under the old `poppins` name so every existing font-poppins class follows.
        poppins: ['"Inter"', "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      screens: {
        xs: "420px",
      },
      // Calmer, more tailored corners than the default pill-heavy scale.
      borderRadius: {
        xl: "0.625rem",
        "2xl": "0.75rem",
        "3xl": "1rem",
      },
      letterSpacing: {
        label: "0.12em",
      },
      boxShadow: {
        "2xs": "0 1px 1px rgb(11 16 51 / 0.04)",
        xs: "0 1px 2px rgb(11 16 51 / 0.06)",
        card: "0 1px 2px rgb(11 16 51 / 0.04), 0 4px 16px -4px rgb(11 16 51 / 0.08)",
        "card-hover": "0 2px 4px rgb(11 16 51 / 0.05), 0 16px 32px -8px rgb(11 16 51 / 0.16)",
        glow: "0 8px 24px -8px rgb(17 17 17 / 0.25)",
        action: "0 6px 16px -6px rgba(17, 17, 17, 0.35)",
        "yn-lg": "0 12px 24px -6px rgba(15, 23, 42, 0.14), 0 4px 8px -4px rgba(15, 23, 42, 0.08)",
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
