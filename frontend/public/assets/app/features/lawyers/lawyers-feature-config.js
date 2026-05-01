const LAWYERS_SUMMARY_CARD_CONFIG = [
    { key: "total", label: "в команде" },
    { key: "team", label: "обычных" },
    { key: "regional", label: "региональных" }
  ];

  const LAWYER_STAT_CARD_CONFIG = [
    { key: "clientCount", label: "клиенты" },
    { key: "subordinateCount", label: "юристы" },
    { key: "regionCount", label: "регионы" }
  ];

  const LAWYER_BOARD_ROLE_FILTER_OPTIONS = [
    { value: "all", label: "Все" },
    { value: "regional", label: "Региональные" },
    { value: "team", label: "Обычные" }
  ];

function buildInviteLawyerDraft() {
    return {
      fullName: "",
      email: "",
      isRegional: false,
      regionIdents: []
    };
  }

function buildLawyerStatItems(lawyer) {
    return LAWYER_STAT_CARD_CONFIG.map((stat) => ({
      ...stat,
      value: stat.key === "regionCount"
        ? (Array.isArray(lawyer?.regionNames) ? lawyer.regionNames.length : 0)
        : (lawyer?.[stat.key] ?? 0)
    }));
  }

function buildLawyerRelationshipSummary(lawyer) {
    if (lawyer?.isRegional) {
      return {
        label: "Связь",
        value: "Курирует обычных юристов",
        isEmpty: false
      };
    }

    const managerName = String(lawyer?.managerLawyer?.fullName || "").trim();
    return {
      label: "Куратор",
      value: managerName || "Не назначен",
      isEmpty: !managerName
    };
  }

function resolveLawyersGridColumnCount(viewportWidth = (window.innerWidth || document.documentElement?.clientWidth || 0)) {
    if (viewportWidth <= 980) {
      return 1;
    }

    if (viewportWidth <= 1220) {
      return 2;
    }

    if (viewportWidth <= 1380) {
      return 3;
    }

    return 4;
  }

const lawyersFeatureConfig = {
    LAWYERS_SUMMARY_CARD_CONFIG,
    LAWYER_BOARD_ROLE_FILTER_OPTIONS,
    LAWYER_STAT_CARD_CONFIG,
    buildInviteLawyerDraft,
    buildLawyerRelationshipSummary,
    buildLawyerStatItems,
    resolveLawyersGridColumnCount
  };

export {
  LAWYERS_SUMMARY_CARD_CONFIG,
  LAWYER_BOARD_ROLE_FILTER_OPTIONS,
  LAWYER_STAT_CARD_CONFIG,
  buildInviteLawyerDraft,
  buildLawyerRelationshipSummary,
  buildLawyerStatItems,
  lawyersFeatureConfig,
  resolveLawyersGridColumnCount
};
