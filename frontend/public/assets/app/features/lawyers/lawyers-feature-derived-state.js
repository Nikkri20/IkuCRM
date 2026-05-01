import { LAWYERS_SUMMARY_CARD_CONFIG, buildLawyerRelationshipSummary, buildLawyerStatItems } from "./lawyers-feature-config.js";

function parseActivityDate(value) {
  const normalizedValue = String(value || "").trim();
  if (!normalizedValue) {
    return null;
  }

  const parsedDate = new Date(normalizedValue);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function formatActivityShortLabel(value) {
  const activityDate = parseActivityDate(value);
  if (!activityDate) {
    return "";
  }

  const today = new Date();
  const todayKey = today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (activityDate.toDateString() === todayKey) {
    return `Сегодня · ${activityDate.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  }

  if (activityDate.toDateString() === yesterday.toDateString()) {
    return `Вчера · ${activityDate.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  }

  return activityDate.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatActivityFullLabel(value) {
  const activityDate = parseActivityDate(value);
  if (!activityDate) {
    return "";
  }

  return activityDate.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getActivityDateGroupKey(value) {
  const activityDate = parseActivityDate(value);
  return activityDate ? activityDate.toISOString().slice(0, 10) : "unknown";
}

function formatActivityDateGroupLabel(value) {
  const activityDate = parseActivityDate(value);
  if (!activityDate) {
    return "Дата не указана";
  }

  return activityDate.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).replace(/\s*г\.$/u, "");
}

function formatLawyerActivityEntry(entry) {
  return {
    ...entry,
    actorLabel: [String(entry?.actorName || "").trim(), String(entry?.actorRole || "").trim()].filter(Boolean).join(" · "),
    shortTimeLabel: formatActivityShortLabel(entry?.createdAt),
    timeBadgeLabel: parseActivityDate(entry?.createdAt)?.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) || "",
    dateGroupKey: getActivityDateGroupKey(entry?.createdAt),
    dateGroupLabel: formatActivityDateGroupLabel(entry?.createdAt),
    fullTimeLabel: formatActivityFullLabel(entry?.createdAt)
  };
}

function groupLawyerActivityEntries(entries) {
  return (Array.isArray(entries) ? entries : []).reduce((groups, entry) => {
    const existingGroup = groups.find((group) => group.key === entry.dateGroupKey);
    if (existingGroup) {
      existingGroup.entries.push(entry);
      return groups;
    }

    groups.push({
      key: entry.dateGroupKey,
      label: entry.dateGroupLabel,
      entries: [entry]
    });
    return groups;
  }, []);
}

function buildLawyerActivityMap(activityLog) {
  const activityMap = (Array.isArray(activityLog) ? activityLog : []).reduce((accumulator, entry) => {
    const relatedLawyerIds = Array.isArray(entry?.relatedLawyerIds) ? entry.relatedLawyerIds : [];
    relatedLawyerIds.forEach((lawyerId) => {
      if (!lawyerId) {
        return;
      }

      if (!accumulator[lawyerId]) {
        accumulator[lawyerId] = [];
      }

      accumulator[lawyerId].push({
        ...entry,
        actorLabel: [String(entry?.actorName || "").trim(), String(entry?.actorRole || "").trim()].filter(Boolean).join(" · "),
        shortTimeLabel: formatActivityShortLabel(entry?.createdAt),
        fullTimeLabel: formatActivityFullLabel(entry?.createdAt)
      });
    });

    return accumulator;
  }, {});

  Object.values(activityMap).forEach((entries) => {
    entries.sort((left, right) => String(right?.createdAt || "").localeCompare(String(left?.createdAt || ""), "ru"));
  });

  return activityMap;
}

function createLawyersDerivedState({ lawyersSelectors, normalizeSearchValue }) {
  function getLawyersBaseDerivedState(component) {
    const cache = component._lawyersDerivedCache || (component._lawyersDerivedCache = {});

    if (
      cache.lawyersRef === component.lawyers
      && cache.activityLogRef === component.activityLog
      && cache.clientsRef === component.clients
      && cache.clientProfileDirectoryRef === component.clientProfileDirectory
      && cache.sortedRegionOptionsRef === component.sortedRegionOptions
    ) {
      return cache.baseState;
    }

    const activityMap = buildLawyerActivityMap(component.activityLog);
    const lawyersWithStatsBase = lawyersSelectors.buildLawyersWithStats(
      component.lawyers,
      component.clients,
      component.clientProfileDirectory,
      component.clientsListStore?.statusCatalog,
      component.sortedRegionOptions
    );
    const activityItems = Array.isArray(component.activityLog) ? component.activityLog : [];
    const lawyersWithStats = lawyersWithStatsBase.map((lawyer) => {
      const relatedEntries = (activityMap[lawyer.id] || []).map(formatLawyerActivityEntry);
      const actorEntries = activityItems
        .filter((entry) => String(entry?.actorName || "").trim() === String(lawyer.fullName || "").trim())
        .filter((entry) => !relatedEntries.some((relatedEntry) => relatedEntry.id === entry.id))
        .map(formatLawyerActivityEntry);

      return {
        ...lawyer,
        activityEntries: [...relatedEntries, ...actorEntries]
          .sort((left, right) => String(right?.createdAt || "").localeCompare(String(left?.createdAt || ""), "ru"))
      };
    }).map((lawyer) => ({
      ...lawyer,
      activityDateGroups: groupLawyerActivityEntries(lawyer.activityEntries)
    }));

    const summary = lawyersWithStats.reduce((accumulator, lawyer) => {
      accumulator.total += 1;
      if (lawyer.isRegional) {
        accumulator.regional += 1;
      } else {
        accumulator.team += 1;
      }
      return accumulator;
    }, {
      total: 0,
      regional: 0,
      team: 0
    });

    const lawyersWithStatsMap = lawyersWithStats.reduce((accumulator, lawyer) => {
      accumulator[lawyer.id] = lawyer;
      return accumulator;
    }, {});

    cache.lawyersRef = component.lawyers;
    cache.activityLogRef = component.activityLog;
    cache.clientsRef = component.clients;
    cache.clientProfileDirectoryRef = component.clientProfileDirectory;
    cache.sortedRegionOptionsRef = component.sortedRegionOptions;
    cache.baseState = {
      lawyersWithStats,
      lawyersWithStatsMap,
      summary,
      summaryCards: LAWYERS_SUMMARY_CARD_CONFIG.map((card) => ({
        ...card,
        value: summary[card.key] ?? 0
      }))
    };

    return cache.baseState;
  }

  function getFilteredLawyersWithStats(component) {
    const cache = component._lawyersDerivedCache || (component._lawyersDerivedCache = {});
    const baseState = getLawyersBaseDerivedState(component);
    const effectiveRegionIdent = component.lawyerBoardEffectiveRegionIdent || "all";
    const normalizedSearchQuery = normalizeSearchValue(component.lawyerBoardSearchQuery);

    if (
      cache.filteredLawyersSource === baseState.lawyersWithStats
      && cache.filteredLawyersQuery === normalizedSearchQuery
      && cache.filteredLawyersRoleFilter === component.lawyerBoardRoleFilter
      && cache.filteredLawyersRegionIdent === effectiveRegionIdent
    ) {
      return cache.filteredLawyers;
    }

    cache.filteredLawyersSource = baseState.lawyersWithStats;
    cache.filteredLawyersQuery = normalizedSearchQuery;
    cache.filteredLawyersRoleFilter = component.lawyerBoardRoleFilter;
    cache.filteredLawyersRegionIdent = effectiveRegionIdent;
    cache.filteredLawyers = baseState.lawyersWithStats.filter((lawyer) => {
      if (component.lawyerBoardRoleFilter === "regional" && !lawyer.isRegional) {
        return false;
      }

      if (component.lawyerBoardRoleFilter === "team" && lawyer.isRegional) {
        return false;
      }

      if (
        effectiveRegionIdent !== "all"
        && !Array.isArray(lawyer.regionIdents || [])
        && !Array.isArray(lawyer.regionNames || [])
      ) {
        return false;
      }

      if (
        effectiveRegionIdent !== "all"
        && !Array.isArray(lawyer.regionIdents || []).includes(effectiveRegionIdent)
      ) {
        return false;
      }

      if (!normalizedSearchQuery) {
        return true;
      }

      const searchHaystack = [
        lawyer.fullName,
        lawyer.email,
        lawyer.roleLabel,
        lawyer.managerLawyer?.fullName,
        ...(Array.isArray(lawyer.regionNames) ? lawyer.regionNames : []),
        ...(Array.isArray(lawyer.clients || []) ? lawyer.clients.map((client) => client.fullName) : [])
      ]
        .map((value) => normalizeSearchValue(value))
        .filter(Boolean);

      return searchHaystack.some((value) => value.includes(normalizedSearchQuery));
    });

    return cache.filteredLawyers;
  }

  function buildLawyersBoardSections(filteredLawyers) {
    const regional = [];
    const team = [];

    (Array.isArray(filteredLawyers) ? filteredLawyers : []).forEach((lawyer) => {
      const enrichedLawyer = {
        ...lawyer,
        relationshipSummary: buildLawyerRelationshipSummary(lawyer),
        statItems: buildLawyerStatItems(lawyer)
      };

      if (lawyer.isRegional) {
        regional.push(enrichedLawyer);
      } else {
        team.push(enrichedLawyer);
      }
    });

    return [
      {
        key: "regional",
        title: "Региональные юристы",
        items: regional
      },
      {
        key: "team",
        title: "Обычные юристы",
        items: team
      }
    ].filter((section) => section.items.length);
  }

  function getLawyersDerivedCache(component) {
    return component._lawyersDerivedCache || (component._lawyersDerivedCache = {});
  }

  function getLawyersBoardColumns(component) {
    const cache = getLawyersDerivedCache(component);
    const filteredLawyers = getFilteredLawyersWithStats(component);
    const columnCount = Math.max(1, Number(component.lawyersGridColumnCount) || 1);

    if (
      cache.boardColumnsSource === filteredLawyers
      && cache.boardColumnsCount === columnCount
    ) {
      return cache.boardColumns;
    }

    const columns = Array.from({ length: columnCount }, () => []);

    filteredLawyers.forEach((lawyer, lawyerIndex) => {
      columns[lawyerIndex % columnCount].push(lawyer);
    });

    cache.boardColumnsSource = filteredLawyers;
    cache.boardColumnsCount = columnCount;
    cache.boardColumns = columns;

    return cache.boardColumns;
  }

  return {
    buildLawyersBoardSections,
    getFilteredLawyersWithStats,
    getLawyersBaseDerivedState,
    getLawyersBoardColumns,
    getLawyersDerivedCache
  };
}

const lawyersFeatureDerivedState = {
  createLawyersDerivedState
};

export { createLawyersDerivedState, lawyersFeatureDerivedState };
