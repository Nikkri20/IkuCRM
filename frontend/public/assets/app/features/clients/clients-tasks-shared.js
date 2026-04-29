const monthFormatter = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric"
});

const fullDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long"
});

const weekdayFormatter = new Intl.DateTimeFormat("ru-RU", {
  weekday: "short"
});

function capitalizeText(value) {
  const text = String(value || "").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function formatLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const normalizedDateKey = String(dateKey || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDateKey)) {
    return null;
  }

  const [year, month, day] = normalizedDateKey.split("-").map((value) => Number.parseInt(value, 10));
  return new Date(year, month - 1, day);
}

function getTodayDateKey() {
  return formatLocalDateKey(new Date());
}

function getMonthStartDate(dateKey) {
  const sourceDate = parseDateKey(dateKey) || new Date();
  return new Date(sourceDate.getFullYear(), sourceDate.getMonth(), 1);
}

function shiftMonth(dateKey, offset) {
  const monthStartDate = getMonthStartDate(dateKey);
  const nextMonthStartDate = new Date(monthStartDate.getFullYear(), monthStartDate.getMonth() + offset, 1);
  return formatLocalDateKey(nextMonthStartDate);
}

function formatMonthLabel(dateKey) {
  return capitalizeText(monthFormatter.format(getMonthStartDate(dateKey)));
}

function formatDateLabel(dateKey) {
  const sourceDate = parseDateKey(dateKey);
  if (!sourceDate) {
    return "Без даты";
  }

  return capitalizeText(fullDateFormatter.format(sourceDate));
}

function getTaskWeekdayLabels() {
  const baseDate = new Date(2026, 0, 5);
  return Array.from({ length: 7 }, (_, index) => {
    const weekdayDate = new Date(baseDate);
    weekdayDate.setDate(baseDate.getDate() + index);
    return capitalizeText(weekdayFormatter.format(weekdayDate)).slice(0, 2);
  });
}

function getEmptyTaskDraft() {
  return {
    id: "",
    clientId: "",
    title: "",
    description: "",
    dueDate: "",
    attachments: []
  };
}

function cloneTaskAttachment(attachment) {
  return attachment && typeof attachment === "object"
    ? { ...attachment }
    : attachment;
}

function buildTaskDraft(task, clientId, dueDate) {
  const sourceTask = task && typeof task === "object" ? task : {};
  const attachments = Array.isArray(sourceTask.attachments) ? sourceTask.attachments : [];

  return {
    id: String(sourceTask.id || "").trim(),
    clientId: String(sourceTask.clientId || clientId || "").trim(),
    title: String(sourceTask.title || "").trim(),
    description: String(sourceTask.description || "").trim(),
    dueDate: String(sourceTask.dueDate || dueDate || getTodayDateKey()).trim(),
    attachments: attachments.map(cloneTaskAttachment)
  };
}

function sortTasks(items) {
  return [...(Array.isArray(items) ? items : [])].sort((left, right) => {
    const leftDueDate = String(left?.dueDate || "");
    const rightDueDate = String(right?.dueDate || "");
    const dueDateComparison = leftDueDate.localeCompare(rightDueDate, "ru");

    if (dueDateComparison !== 0) {
      return dueDateComparison;
    }

    return String(left?.title || "").localeCompare(String(right?.title || ""), "ru");
  });
}

const clientsTasksShared = {
  buildTaskDraft,
  capitalizeText,
  formatDateLabel,
  formatLocalDateKey,
  formatMonthLabel,
  getEmptyTaskDraft,
  getMonthStartDate,
  getTaskWeekdayLabels,
  getTodayDateKey,
  parseDateKey,
  shiftMonth,
  sortTasks
};

export {
  buildTaskDraft,
  capitalizeText,
  clientsTasksShared,
  formatDateLabel,
  formatLocalDateKey,
  formatMonthLabel,
  getEmptyTaskDraft,
  getMonthStartDate,
  getTaskWeekdayLabels,
  getTodayDateKey,
  parseDateKey,
  shiftMonth,
  sortTasks
};


