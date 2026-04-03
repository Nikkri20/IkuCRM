import { IKU_THEME_TOKENS } from "../../runtime/theme-tokens.js";

function resolveBrandingTheme(themeName, accentName) {
  const theme = IKU_THEME_TOKENS.themes?.[themeName] || IKU_THEME_TOKENS.themes?.light || {};
  const accent = IKU_THEME_TOKENS.accents?.[accentName] || IKU_THEME_TOKENS.accents?.default || {};
  const accentTheme = accent?.[themeName] || accent?.light || {};
  return { ...theme, ...accentTheme };
}

function ensureMetaTag(name) {
  let metaTag = document.querySelector(`meta[name="${name}"]`);
  if (!metaTag) {
    metaTag = document.createElement("meta");
    metaTag.setAttribute("name", name);
    document.head.appendChild(metaTag);
  }

  return metaTag;
}

function applyAppBranding(themeName, accentName) {
  if (typeof document === "undefined") {
    return;
  }

  const normalizedTheme = themeName === "dark" ? "dark" : "light";
  const normalizedAccent = accentName || "default";
  const brandingTheme = resolveBrandingTheme(normalizedTheme, normalizedAccent);
  const themeColor = normalizedTheme === "dark"
    ? (brandingTheme.surface || "#0f1724")
    : (brandingTheme.surface || "#f3f6fb");

  ensureMetaTag("theme-color").setAttribute("content", themeColor);
}

export {
  applyAppBranding,
  ensureMetaTag,
  resolveBrandingTheme
};
