/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    screens: {
      xs: "480px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        poppins: ["var(--font-sans)"],
      },
      colors: {
        brand: {
          DEFAULT: "var(--brand)",
          soft: "var(--brand-soft)",
          tint: "var(--brand-tint)",
        },
        action: {
          DEFAULT: "var(--action)",
          hover: "var(--action-hover)",
        },
        "on-action": "var(--on-action)",
        retail: {
          DEFAULT: "var(--retail)",
          hover: "var(--retail-hover)",
          border: "var(--retail-border)",
        },
        "on-retail": "var(--on-retail)",
        surface: {
          DEFAULT: "var(--surface)",
          page: "var(--surface-page)",
          sunken: "var(--surface-sunken)",
          inverse: "var(--surface-inverse)",
          "inverse-raised": "var(--surface-inverse-raised)",
        },
        ink: {
          DEFAULT: "var(--ink)",
          muted: "var(--ink-muted)",
          subtle: "var(--ink-subtle)",
          inverse: "var(--ink-inverse)",
          "inverse-muted": "var(--ink-inverse-muted)",
        },
        border: {
          DEFAULT: "var(--border)",
          control: "var(--border-control)",
          inverse: "var(--border-inverse)",
        },
        success: {
          DEFAULT: "var(--success)",
          bg: "var(--success-bg)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          bg: "var(--warning-bg)",
        },
        danger: {
          DEFAULT: "var(--danger)",
          bg: "var(--danger-bg)",
        },
        info: {
          DEFAULT: "var(--info)",
          bg: "var(--info-bg)",
        },
        link: "var(--link)",
        focus: "var(--focus)",
        star: "var(--star)",
        overlay: "var(--overlay)",
      },
      fontSize: {
        display: ["2.625rem", { lineHeight: "1.15", fontWeight: "800", letterSpacing: "-0.02em" }],
        h1: ["2rem", { lineHeight: "1.2", fontWeight: "700", letterSpacing: "-0.015em" }],
        h2: ["1.5rem", { lineHeight: "1.25", fontWeight: "700", letterSpacing: "-0.01em" }],
        h3: ["1.125rem", { lineHeight: "1.35", fontWeight: "700" }],
        "body-lg": ["1rem", { lineHeight: "1.6", fontWeight: "400" }],
        body: ["0.875rem", { lineHeight: "1.55", fontWeight: "400" }],
        label: ["0.875rem", { lineHeight: "1.4", fontWeight: "600" }],
        "title-card": ["0.9375rem", { lineHeight: "1.35", fontWeight: "600" }],
        caption: ["0.75rem", { lineHeight: "1.4", fontWeight: "400" }],
        overline: ["0.75rem", { lineHeight: "1.3", fontWeight: "700", letterSpacing: "0.06em" }],
        "price-lg": ["1.75rem", { lineHeight: "1.15", fontWeight: "800" }],
        price: ["1.125rem", { lineHeight: "1.2", fontWeight: "800" }],
        stat: ["1.5rem", { lineHeight: "1.15", fontWeight: "800" }],
      },
      maxWidth: {
        content: "var(--content-max)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)",
        full: "var(--radius-full)",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
        action: "var(--shadow-action)",
      },
      zIndex: {
        "card-overlay": "20",
        header: "40",
        modal: "50",
      },
    },
  },
  plugins: [],
};
