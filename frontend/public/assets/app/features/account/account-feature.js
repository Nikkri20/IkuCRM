import { IKU_THEME_TOKENS } from "../../../runtime/theme-tokens.js";

const ACCOUNT_NAME_MAX_LENGTH = 18;
const ACCOUNT_ROLE_MAX_LENGTH = 24;

function normalizeDisplayText(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function truncateByCharacters(value, maxLength) {
  const normalizedValue = normalizeDisplayText(value);
  const characters = Array.from(normalizedValue);

  if (characters.length <= maxLength) {
    return normalizedValue;
  }

  return `${characters.slice(0, maxLength).join("")}...`;
}

function normalizeAccountRole(value) {
  const role = normalizeDisplayText(value);
  const normalizedRole = role.toLocaleLowerCase("ru-RU");

  if (normalizedRole === "глава") {
    return "Глава";
  }

  if (normalizedRole === "региональный юрист") {
    return "Региональный юрист";
  }

  if (normalizedRole === "юрист" || normalizedRole === "обычный юрист" || normalizedRole === "юрист команды") {
    return "Юрист";
  }

  return truncateByCharacters(role, ACCOUNT_ROLE_MAX_LENGTH);
}

function createAccentOptions() {
  return Object.entries(IKU_THEME_TOKENS?.accents || {}).map(([value, config]) => ({
    value,
    label: config.name,
    swatch: config.swatch
  }));
}

function createAccountFeature(runtime, initialAccount) {
  const {
    APP_CONFIG,
    applyTheme,
    getStoredAccent,
    getStoredTheme,
    goToRoute,
    readFileAsDataUrl
  } = runtime;

  return {
    theme: getStoredTheme(),
    themeDraft: getStoredTheme(),
    accent: getStoredAccent(),
    accentDraft: getStoredAccent(),
    avatarDraft: initialAccount.avatarUrl || "",
    isAccountOpen: false,
    isAccountClosing: false,
    account: initialAccount,
    accentOptions: createAccentOptions(),

    initAccountFeature() {
      applyTheme(this.theme, this.accent);
    },

    getAccountDisplayName(name) {
      return truncateByCharacters(name, ACCOUNT_NAME_MAX_LENGTH);
    },

    getAccountDisplayRole(role) {
      return normalizeAccountRole(role);
    },

    get themeAriaLabel() {
      return this.themeDraft === "dark" ? "Включить светлую тему" : "Включить темную тему";
    },

    toggleTheme() {
      this.themeDraft = this.themeDraft === "dark" ? "light" : "dark";
      applyTheme(this.themeDraft, this.accentDraft);
    },

    setAccent(accent) {
      this.accentDraft = accent;
      applyTheme(this.themeDraft, this.accentDraft);
    },

    openAccount() {
      this.isAccountClosing = false;
      this.themeDraft = this.theme;
      this.accentDraft = this.accent;
      this.avatarDraft = this.account.avatarUrl;
      applyTheme(this.themeDraft, this.accentDraft);
      this.isAccountOpen = true;
    },

    closeAccount() {
      const shouldCloseInstantly = Boolean(this.isActivityHistoryOpen);
      this.isAccountClosing = shouldCloseInstantly;
      if (shouldCloseInstantly) {
        this.closeActivityHistory?.();
      }
      this.themeDraft = this.theme;
      this.accentDraft = this.accent;
      this.avatarDraft = this.account.avatarUrl;
      applyTheme(this.theme, this.accent);

      this.isAccountOpen = false;
      window.setTimeout(() => {
        this.isAccountClosing = false;
      }, 320);
    },

    async saveAccountSettings() {
      this.theme = this.themeDraft;
      this.accent = this.accentDraft;
      await this.commitWorkspaceMutation?.("updateAccount", {
        avatarUrl: this.avatarDraft
      });
      localStorage.setItem("ikucrm-accent", this.accent);
      localStorage.setItem("ikucrm-theme", this.theme);
      applyTheme(this.theme, this.accent);
      this.closeAccount();
    },

    async uploadAvatar(event) {
      const file = (event.target.files || [])[0];

      if (!file) {
        return;
      }

      try {
        this.avatarDraft = await readFileAsDataUrl(file);
      } finally {
        event.target.value = "";
      }
    },

    clearAvatar() {
      this.avatarDraft = "";
    },

    logout() {
      goToRoute(APP_CONFIG.routes.login);
    }
  };
}

export { createAccountFeature };
