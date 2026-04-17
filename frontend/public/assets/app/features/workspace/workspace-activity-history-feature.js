import { trimValue } from "../../services/workspace/workspace-data-service-shared.js";

function parseActivityDate(value) {
  const normalizedValue = trimValue(value);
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
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (activityDate.toDateString() === today.toDateString()) {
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

function formatActivityTimeBadge(value) {
  const activityDate = parseActivityDate(value);
  if (!activityDate) {
    return "";
  }

  return activityDate.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function getActivityDateGroupKey(value) {
  const activityDate = parseActivityDate(value);
  if (!activityDate) {
    return "unknown";
  }

  return activityDate.toISOString().slice(0, 10);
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

const ACTIVITY_ACTION_LABELS = Object.freeze({
  client_assigned: "Назначение клиента",
  client_unassigned: "Снятие клиента",
  lawyer_account_granted: "Выдача аккаунта",
  lawyer_account_issued: "Выдача аккаунта",
  lawyer_created: "Добавление юриста",
  lawyer_deleted: "Удаление юриста",
  lawyer_regional_disabled: "Снятие прав",
  lawyer_regional_enabled: "Выдача прав",
  lawyer_region_added: "Добавление региона",
  lawyer_region_removed: "Удаление региона",
  lawyer_region_status_enabled: "Выдача прав",
  lawyer_region_status_disabled: "Снятие прав",
  manager_assigned: "Назначение куратора",
  manager_removed: "Снятие куратора",
  subordinate_added: "Добавление в команду",
  subordinate_removed: "Снятие с команды",
  task_completed: "Завершение задачи",
  task_created: "Добавление задачи",
  task_deleted: "Удаление задачи",
  task_updated: "Изменение задачи"
});

function getActivityActionLabel(entry) {
  const kindLabel = ACTIVITY_ACTION_LABELS[trimValue(entry?.kind)];
  if (kindLabel) {
    return kindLabel;
  }

  const summary = trimValue(entry?.summary);
  if (!summary) {
    return "Обновление данных";
  }

  return summary
    .replace(/\s+[«"].+[»"]$/u, "")
    .replace(/\s+у\s+[«"].+[»"]$/u, "");
}

function normalizeHistoryEntries(entries) {
  return (Array.isArray(entries) ? entries : [])
    .map((entry) => ({
      ...entry,
      actionLabel: getActivityActionLabel(entry),
      actorLabel: [trimValue(entry?.actorName), trimValue(entry?.actorRole)].filter(Boolean).join(" · "),
      shortTimeLabel: formatActivityShortLabel(entry?.createdAt),
      timeBadgeLabel: formatActivityTimeBadge(entry?.createdAt),
      dateGroupKey: getActivityDateGroupKey(entry?.createdAt),
      dateGroupLabel: formatActivityDateGroupLabel(entry?.createdAt),
      fullTimeLabel: formatActivityFullLabel(entry?.createdAt)
    }))
    .sort((left, right) => String(right?.createdAt || "").localeCompare(String(left?.createdAt || ""), "ru"));
}

function groupHistoryEntriesByDate(entries) {
  return entries.reduce((groups, entry) => {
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

function createWorkspaceActivityHistoryFeature() {
  return {
    isActivityHistoryOpen: false,
    activityHistoryTitle: "",
    activityHistorySubtitle: "",
    activityHistoryEntriesSource: [],

    get activityHistoryEntries() {
      return normalizeHistoryEntries(this.activityHistoryEntriesSource).slice(0, 24);
    },

    get activityHistoryDateGroups() {
      return groupHistoryEntriesByDate(this.activityHistoryEntries);
    },

    openActivityHistory(options = {}) {
      const sourceOptions = options && typeof options === "object" ? options : {};
      this.activityHistoryTitle = trimValue(sourceOptions.title) || "История действий";
      this.activityHistorySubtitle = trimValue(sourceOptions.subtitle);
      this.activityHistoryEntriesSource = Array.isArray(sourceOptions.entries) ? sourceOptions.entries : [];
      this.isActivityHistoryOpen = true;
    },

    closeActivityHistory() {
      this.isActivityHistoryOpen = false;
    },

    openAccountActivityHistory() {
      const currentActorName = trimValue(this.account?.name);
      const sourceEntries = (Array.isArray(this.activityLog) ? this.activityLog : []).filter((entry) =>
        trimValue(entry?.actorName) === currentActorName
      );

      this.openActivityHistory({
        title: "История действий",
        subtitle: "",
        entries: sourceEntries
      });
    },

    openLawyerActivityHistory(lawyerId) {
      const lawyer = this.lawyersWithStatsMap?.[lawyerId] || null;
      if (!lawyer) {
        return;
      }

      this.openActivityHistory({
        title: "История действий юриста",
        subtitle: lawyer.fullName,
        entries: lawyer.activityEntries || []
      });
    }
  };
}

export { createWorkspaceActivityHistoryFeature };


