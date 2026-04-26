const CLIENT_PROFILE_FIELD_CONFIG = [
    { key: "regionName", label: "Регион", inputType: "", editable: true, emptyValue: "-" },
    { key: "city", label: "Город", inputType: "text", editable: true, emptyValue: "-" },
    { key: "phone", label: "Номер телефона", inputType: "text", editable: true, emptyValue: "-" },
    { key: "email", label: "Почта", inputType: "email", editable: true, emptyValue: "-" },
    { key: "vk", label: "ВКонтакте", inputType: "text", editable: true, emptyValue: "Не указано" },
    { key: "telegram", label: "Телеграм", inputType: "text", editable: true, emptyValue: "Не указано" }
  ];

  const CLIENTS_TABLE_HEAD_STYLES = {
    light: {
      all: {
        background: "linear-gradient(90deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.06) 100%)",
        borderBottomColor: "var(--line)",
        boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
        color: "var(--muted)"
      },
      new: {
        background: "linear-gradient(90deg, rgba(129, 141, 162, 0.28) 0%, rgba(129, 141, 162, 0.16) 100%)",
        borderBottomColor: "rgba(129, 141, 162, 0.26)",
        boxShadow: "inset 0 1px 0 rgba(129, 141, 162, 0.22)",
        color: "#6f7c90"
      },
      collecting: {
        background: "linear-gradient(90deg, rgba(56, 169, 255, 0.3) 0%, rgba(56, 169, 255, 0.18) 100%)",
        borderBottomColor: "rgba(56, 169, 255, 0.28)",
        boxShadow: "inset 0 1px 0 rgba(56, 169, 255, 0.24)",
        color: "#186cae"
      },
      authorities: {
        background: "linear-gradient(90deg, rgba(115, 103, 240, 0.32) 0%, rgba(115, 103, 240, 0.2) 100%)",
        borderBottomColor: "rgba(115, 103, 240, 0.3)",
        boxShadow: "inset 0 1px 0 rgba(115, 103, 240, 0.26)",
        color: "#4f45c5"
      },
      review: {
        background: "linear-gradient(90deg, rgba(47, 114, 222, 0.3) 0%, rgba(47, 114, 222, 0.18) 100%)",
        borderBottomColor: "rgba(47, 114, 222, 0.28)",
        boxShadow: "inset 0 1px 0 rgba(47, 114, 222, 0.24)",
        color: "#1f56ae"
      },
      courtPrep: {
        background: "linear-gradient(90deg, rgba(181, 95, 230, 0.34) 0%, rgba(181, 95, 230, 0.2) 100%)",
        borderBottomColor: "rgba(181, 95, 230, 0.3)",
        boxShadow: "inset 0 1px 0 rgba(181, 95, 230, 0.26)",
        color: "#8a39be"
      },
      court: {
        background: "linear-gradient(90deg, rgba(227, 138, 46, 0.34) 0%, rgba(227, 138, 46, 0.2) 100%)",
        borderBottomColor: "rgba(227, 138, 46, 0.3)",
        boxShadow: "inset 0 1px 0 rgba(227, 138, 46, 0.26)",
        color: "#ba620f"
      },
      terminated: {
        background: "linear-gradient(90deg, rgba(223, 75, 91, 0.3) 0%, rgba(223, 75, 91, 0.18) 100%)",
        borderBottomColor: "rgba(223, 75, 91, 0.28)",
        boxShadow: "inset 0 1px 0 rgba(223, 75, 91, 0.24)",
        color: "#b92c40"
      },
      completed: {
        background: "linear-gradient(90deg, rgba(44, 167, 109, 0.3) 0%, rgba(44, 167, 109, 0.18) 100%)",
        borderBottomColor: "rgba(44, 167, 109, 0.28)",
        boxShadow: "inset 0 1px 0 rgba(44, 167, 109, 0.24)",
        color: "#197f4d"
      }
    },
    dark: {
      all: {
        background: "linear-gradient(90deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.08) 100%)",
        borderBottomColor: "var(--panel-border)",
        boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        color: "rgba(191, 204, 227, 0.8)"
      },
      new: {
        background: "linear-gradient(90deg, rgba(129, 141, 162, 0.4) 0%, rgba(129, 141, 162, 0.24) 100%)",
        borderBottomColor: "rgba(129, 141, 162, 0.3)",
        boxShadow: "inset 0 1px 0 rgba(129, 141, 162, 0.26)",
        color: "#bbc5d6"
      },
      collecting: {
        background: "linear-gradient(90deg, rgba(56, 169, 255, 0.52) 0%, rgba(56, 169, 255, 0.3) 100%)",
        borderBottomColor: "rgba(56, 169, 255, 0.38)",
        boxShadow: "inset 0 1px 0 rgba(127, 207, 255, 0.2)",
        color: "#9bdaff"
      },
      authorities: {
        background: "linear-gradient(90deg, rgba(115, 103, 240, 0.56) 0%, rgba(115, 103, 240, 0.32) 100%)",
        borderBottomColor: "rgba(115, 103, 240, 0.4)",
        boxShadow: "inset 0 1px 0 rgba(190, 183, 255, 0.18)",
        color: "#c0bbff"
      },
      review: {
        background: "linear-gradient(90deg, rgba(47, 114, 222, 0.52) 0%, rgba(47, 114, 222, 0.3) 100%)",
        borderBottomColor: "rgba(47, 114, 222, 0.38)",
        boxShadow: "inset 0 1px 0 rgba(152, 194, 255, 0.18)",
        color: "#9fc7ff"
      },
      courtPrep: {
        background: "linear-gradient(90deg, rgba(181, 95, 230, 0.58) 0%, rgba(181, 95, 230, 0.32) 100%)",
        borderBottomColor: "rgba(181, 95, 230, 0.4)",
        boxShadow: "inset 0 1px 0 rgba(225, 190, 246, 0.18)",
        color: "#dfbcf4"
      },
      court: {
        background: "linear-gradient(90deg, rgba(227, 138, 46, 0.56) 0%, rgba(227, 138, 46, 0.32) 100%)",
        borderBottomColor: "rgba(227, 138, 46, 0.4)",
        boxShadow: "inset 0 1px 0 rgba(255, 212, 168, 0.16)",
        color: "#ffd39a"
      },
      terminated: {
        background: "linear-gradient(90deg, rgba(223, 75, 91, 0.52) 0%, rgba(223, 75, 91, 0.3) 100%)",
        borderBottomColor: "rgba(223, 75, 91, 0.38)",
        boxShadow: "inset 0 1px 0 rgba(255, 190, 197, 0.16)",
        color: "#ffbac3"
      },
      completed: {
        background: "linear-gradient(90deg, rgba(44, 167, 109, 0.52) 0%, rgba(44, 167, 109, 0.3) 100%)",
        borderBottomColor: "rgba(44, 167, 109, 0.38)",
        boxShadow: "inset 0 1px 0 rgba(179, 240, 208, 0.16)",
        color: "#a7ebc8"
      }
    }
  };

function buildClientProfileFields(selectedClientProfile) {
    return CLIENT_PROFILE_FIELD_CONFIG.map((field) => ({
      ...field,
      readValue: selectedClientProfile?.[field.key] || field.emptyValue
    }));
  }

function getClientsTableHeadStyle(tone = "all") {
    const themeKey = document.body.classList.contains("theme-dark") ? "dark" : "light";
    return CLIENTS_TABLE_HEAD_STYLES[themeKey]?.[tone] || CLIENTS_TABLE_HEAD_STYLES[themeKey].all;
  }

const clientsFeatureConfig = {
    buildClientProfileFields,
    getClientsTableHeadStyle
  };

export {
  CLIENT_PROFILE_FIELD_CONFIG,
  buildClientProfileFields,
  clientsFeatureConfig,
  getClientsTableHeadStyle
};
