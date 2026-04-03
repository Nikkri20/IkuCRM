const ACCENTS = {
  default: {
    name: "Бирюзовый",
    swatch: "#0fb1bc",
    light: {
      brand: "#0fb1bc",
      brandDark: "#0c8e97",
      brandRgb: "15, 177, 188",
      brandTintRgb: "214, 247, 250",
      eyebrow: "#0fb1bc",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(54%) sepia(69%) saturate(967%) hue-rotate(138deg) brightness(94%) contrast(88%)"
    },
    dark: {
      brand: "#0fb1bc",
      brandDark: "#36c4ce",
      brandRgb: "15, 177, 188",
      brandTintRgb: "170, 235, 240",
      eyebrow: "#b7f4f8",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(54%) sepia(69%) saturate(967%) hue-rotate(138deg) brightness(94%) contrast(88%)"
    }
  },
  orange: {
    name: "Оранжевый",
    swatch: "#f59e0b",
    light: {
      brand: "#f59e0b",
      brandDark: "#d97706",
      brandRgb: "245, 158, 11",
      brandTintRgb: "253, 230, 138",
      eyebrow: "#d97706",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(66%) sepia(64%) saturate(1703%) hue-rotate(355deg) brightness(99%) contrast(93%)"
    },
    dark: {
      brand: "#f59e0b",
      brandDark: "#fbbf24",
      brandRgb: "245, 158, 11",
      brandTintRgb: "253, 230, 138",
      eyebrow: "#fde68a",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(66%) sepia(64%) saturate(1703%) hue-rotate(355deg) brightness(99%) contrast(93%)"
    }
  },
  violet: {
    name: "Фиолетовый",
    swatch: "#8b5cf6",
    light: {
      brand: "#8b5cf6",
      brandDark: "#7c3aed",
      brandRgb: "139, 92, 246",
      brandTintRgb: "221, 214, 254",
      eyebrow: "#7c3aed",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(46%) sepia(77%) saturate(2479%) hue-rotate(239deg) brightness(99%) contrast(94%)"
    },
    dark: {
      brand: "#8b5cf6",
      brandDark: "#a78bfa",
      brandRgb: "139, 92, 246",
      brandTintRgb: "221, 214, 254",
      eyebrow: "#ddd6fe",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(46%) sepia(77%) saturate(2479%) hue-rotate(239deg) brightness(99%) contrast(94%)"
    }
  },
  red: {
    name: "Красный",
    swatch: "#ef4444",
    light: {
      brand: "#ef4444",
      brandDark: "#dc2626",
      brandRgb: "239, 68, 68",
      brandTintRgb: "254, 202, 202",
      eyebrow: "#dc2626",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(44%) sepia(88%) saturate(2868%) hue-rotate(337deg) brightness(95%) contrast(97%)"
    },
    dark: {
      brand: "#ef4444",
      brandDark: "#f87171",
      brandRgb: "239, 68, 68",
      brandTintRgb: "254, 202, 202",
      eyebrow: "#fecaca",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(44%) sepia(88%) saturate(2868%) hue-rotate(337deg) brightness(95%) contrast(97%)"
    }
  },
  emerald: {
    name: "Изумрудный",
    swatch: "#10b981",
    light: {
      brand: "#10b981",
      brandDark: "#059669",
      brandRgb: "16, 185, 129",
      brandTintRgb: "167, 243, 208",
      eyebrow: "#059669",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(52%) sepia(73%) saturate(540%) hue-rotate(115deg) brightness(93%) contrast(93%)"
    },
    dark: {
      brand: "#10b981",
      brandDark: "#34d399",
      brandRgb: "16, 185, 129",
      brandTintRgb: "167, 243, 208",
      eyebrow: "#a7f3d0",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(52%) sepia(73%) saturate(540%) hue-rotate(115deg) brightness(93%) contrast(93%)"
    }
  }
};

const IKU_THEME_TOKENS = {
  ui: {
    radiusLg: "22px",
    radiusMd: "10px",
    radiusSm: "12px",
    radiusPanel: "28px",
    radiusPanelTablet: "24px",
    radiusPanelMobile: "20px",
    radiusItem: "18px",
    layoutGap: "12px",
    sidebarOuterWidth: "84px",
    sidebarInnerWidth: "76px",
    sidebarExpandedWidth: "274px",
    sidebarIconWrapSize: "46px",
    durationFast: "0.2s",
    durationBase: "0.3s",
    durationSlow: "0.4s",
    easingStandard: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    focusRingSize: "3px",
    focusRingSoft: "0.1",
    focusRingStrong: "0.12",
    brandHoverSoftAlpha: "0.08",
    brandHoverDarkAlpha: "0.12",
    authCardPadding: "28px 20px 18px",
    workspacePadding: "36px",
    workspacePaddingTablet: "28px 22px",
    workspacePaddingMobile: "22px 16px",
    cardPadding: "24px",
    cardPaddingMobile: "18px",
    authLogoSize: "96px",
    authLogoSizeMobile: "84px",
    shadowSidebarLight: "0 18px 40px rgba(50, 72, 105, 0.06)",
    shadowSidebarMobile: "0 16px 36px rgba(50, 72, 105, 0.12)",
    shadowWorkspaceLight: "0 20px 44px rgba(50, 72, 105, 0.08)",
    shadowWorkspaceDark: "0 20px 44px rgba(3, 9, 20, 0.34)"
  },
  palette: {
    brand: {
      50: "#eefcfd",
      100: "#d4f6f8",
      200: "#aaebf0",
      300: "#70d8e0",
      400: "#36c4ce",
      500: "#0fb1bc",
      600: "#0a96a0",
      700: "#0c7981",
      800: "#105f66",
      900: "#114f55"
    },
    surface: "#f5ffff",
    ink: "#30394a",
    muted: "#9099ad",
    line: "#e8edf5"
  },
  accents: ACCENTS,
  themes: {
    light: {
      brand: "#0fb1bc",
      brandDark: "#0c8e97",
      brandRgb: "15, 177, 188",
      brandTintRgb: "214, 247, 250",
      surface: "#f5ffff",
      surfaceStrong: "#f5ffff",
      surfaceMuted: "#f5ffff",
      line: "#e3e8ef",
      text: "#30394a",
      muted: "#9099ad",
      shadowCard: "0 18px 40px rgba(50, 72, 105, 0.08)",
      workspacePanel: "rgba(245, 255, 255, 0.98)",
      sidebarSurface: "rgba(245, 255, 255, 0.92)",
      panelBorder: "rgba(227, 232, 239, 0.9)",
      eyebrow: "#0fb1bc",
      iconMutedFilter: "grayscale(1) saturate(0) opacity(0.68)",
      iconActiveFilter: "brightness(0) invert(1)",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(54%) sepia(69%) saturate(967%) hue-rotate(138deg) brightness(94%) contrast(88%)"
    },
    dark: {
      brand: "#0fb1bc",
      brandDark: "#36c4ce",
      brandRgb: "15, 177, 188",
      brandTintRgb: "170, 235, 240",
      surface: "#0f1724",
      surfaceStrong: "#151f2f",
      surfaceMuted: "#1b2536",
      line: "rgba(138, 160, 190, 0.2)",
      text: "#eef4ff",
      muted: "#94a4c1",
      shadowCard: "0 18px 40px rgba(3, 9, 20, 0.4)",
      workspacePanel: "rgba(21, 31, 47, 0.98)",
      sidebarSurface: "rgba(21, 31, 47, 0.94)",
      panelBorder: "rgba(138, 160, 190, 0.15)",
      eyebrow: "#b7f4f8",
      iconMutedFilter:
        "brightness(0) saturate(100%) invert(92%) sepia(9%) saturate(352%) hue-rotate(180deg) brightness(102%) contrast(101%)",
      iconActiveFilter: "brightness(0) invert(1)",
      iconCollapsedActiveFilter:
        "brightness(0) saturate(100%) invert(54%) sepia(69%) saturate(967%) hue-rotate(138deg) brightness(94%) contrast(88%)"
    }
  }
};

function hexToRgbSpaced(hex) {
  const h = (hex || "").replace("#", "");
  if (h.length !== 6) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

function commaRgbToSpaced(rgb) {
  return (rgb || "").replace(/,\s*/g, " ");
}

function setThemeVariables(themeName, accentName = "default") {
  if (typeof document === "undefined") {
    return;
  }

  const theme = IKU_THEME_TOKENS.themes[themeName] || IKU_THEME_TOKENS.themes.light;
  const accent = IKU_THEME_TOKENS.accents[accentName] || IKU_THEME_TOKENS.accents.default;
  const accentTheme = accent[themeName] || accent.light;
  const mergedTheme = { ...theme, ...accentTheme };
  const root = document.documentElement;

  Object.entries(IKU_THEME_TOKENS.ui).forEach(([key, value]) => {
    const cssVarName = key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
    root.style.setProperty(`--${cssVarName}`, value);
  });

  Object.entries(mergedTheme).forEach(([key, value]) => {
    const cssVarName = key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
    root.style.setProperty(`--${cssVarName}`, value);
  });

  // Sync Tailwind CSS variables (--color-brand etc.) used via tailwind.config.cjs
  if (mergedTheme.brandRgb) {
    root.style.setProperty("--color-brand", commaRgbToSpaced(mergedTheme.brandRgb));
  }
  if (mergedTheme.brandTintRgb) {
    root.style.setProperty("--color-brand-soft", commaRgbToSpaced(mergedTheme.brandTintRgb));
  }
  if (mergedTheme.brandDark) {
    const rgb = hexToRgbSpaced(mergedTheme.brandDark);
    if (rgb) root.style.setProperty("--color-brand-dark", rgb);
  }
}

export { IKU_THEME_TOKENS, setThemeVariables };

