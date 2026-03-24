/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/**/*.html",
    "./public/assets/app/**/*.js",
    "./public/assets/entries/**/*.js",
    "./public/assets/views/**/*.html"
  ],
  darkMode: ["class", ".theme-dark"],
  theme: {
    screens: {
      phone: "480px",
      tablet: "768px",
      laptop: "1024px",
      desktop: "1280px",
      wide: "1536px"
    },
    extend: {
      colors: {
        white: "#f5ffff",
        brand: {
          DEFAULT: "rgb(var(--color-brand) / <alpha-value>)",
          dark: "rgb(var(--color-brand-dark) / <alpha-value>)",
          soft: "rgb(var(--color-brand-soft) / <alpha-value>)"
        },
        ink: {
          DEFAULT: "rgb(var(--color-text) / <alpha-value>)",
          muted: "rgb(var(--color-muted) / <alpha-value>)"
        },
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)"
      },
      boxShadow: {
        panel: "0 22px 60px rgb(15 23 42 / 0.10)",
        "panel-dark": "0 22px 60px rgb(3 9 20 / 0.38)",
        glow: "0 0 0 1px rgb(var(--color-brand) / 0.16), 0 18px 40px rgb(var(--color-brand) / 0.16)"
      },
      borderRadius: {
        panel: "1.75rem",
        card: "1.35rem",
        "sidebar-item": "1.15rem"
      },
      width: {
        sidebar: "var(--sidebar-width)",
        "sidebar-expanded": "var(--sidebar-expanded)",
        "sidebar-inner": "4.75rem",
        "sidebar-inner-expanded": "calc(var(--sidebar-expanded) - 1rem)"
      },
      height: {
        "viewport-shell": "calc(100vh - 1.5rem)",
        workspace: "calc(100vh - 1.5rem)"
      },
      minHeight: {
        "sidebar-item": "3.75rem",
        "lawyer-card": "13rem"
      },
      maxHeight: {
        modal: "calc(100vh - 2.5rem)",
        panel: "70vh"
      },
      gridTemplateColumns: {
        "workspace-main": "minmax(0, 1fr) minmax(23rem, 31rem)",
        "workspace-main-wide": "minmax(0, 1fr) minmax(25rem, 34rem)",
        "client-profile": "minmax(0, 1fr) minmax(22rem, 34rem)",
        "clients-table": "minmax(12rem, 1.08fr) minmax(9rem, 0.78fr) minmax(12rem, 0.92fr) minmax(8rem, 0.64fr) minmax(10.5rem, 0.82fr)",
        "lawyers-table": "minmax(12rem, 1.2fr) minmax(9rem, 0.85fr) minmax(9rem, 0.95fr) 6rem 8rem 7rem",
        identity: "auto minmax(0, 1fr)",
        organizer: "minmax(0, 1fr) minmax(18rem, 24rem)"
      },
      letterSpacing: {
        display: "-0.06em",
        label: "0.18em"
      },
      transitionProperty: {
        width: "width"
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "sans-serif"]
      }
    }
  },
  plugins: []
};
