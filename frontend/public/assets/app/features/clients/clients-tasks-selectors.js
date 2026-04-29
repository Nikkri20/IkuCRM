import {
  formatDateLabel,
  formatLocalDateKey,
  getMonthStartDate,
  getTodayDateKey,
  parseDateKey,
  sortTasks
} from "./clients-tasks-shared.js";
import { getClientProfileStore, getClientsListStore, getTasksStore } from "./clients-store-access.js";

function getScopedTasks(component) {
  const tasksStore = getTasksStore(component);
  const allTasks = Array.isArray(tasksStore.tasks) ? tasksStore.tasks : [];
  if (component.account?.role === "Глава") {
    return allTasks;
  }

  const assignedRegionIdent = String(component.account?.assignedRegionIdent || "").trim();
  if (!assignedRegionIdent) {
    return allTasks;
  }

  const clientsListStore = getClientsListStore(component);
  const clientsById = Object.fromEntries(
    (Array.isArray(clientsListStore.clients) ? clientsListStore.clients : []).map((client) => [client.id, client])
  );

  return allTasks.filter((taskItem) => clientsById[taskItem.clientId]?.regionIdent === assignedRegionIdent);
}

function buildTaskWithContext(component, taskItem) {
  const clientsListStore = getClientsListStore(component);
  const client = (Array.isArray(clientsListStore.clients) ? clientsListStore.clients : [])
    .find((clientItem) => clientItem.id === taskItem.clientId) || null;
  const lawyerId = component.clientProfileDirectory?.[taskItem.clientId]?.lawyerId || "";
  const lawyer = (Array.isArray(component.lawyers) ? component.lawyers : [])
    .find((lawyerItem) => lawyerItem.id === lawyerId) || null;
  const todayDateKey = getTodayDateKey();
  const attachments = Array.isArray(taskItem.attachments) ? taskItem.attachments : [];

  return {
    ...taskItem,
    client,
    clientName: client?.fullName || "Клиент не найден",
    clientRegionName: client?.regionName || "",
    lawyerName: lawyer?.fullName || "",
    dueDateLabel: formatDateLabel(taskItem.dueDate),
    attachmentCount: attachments.length,
    descriptionPreview: String(taskItem.description || "").trim(),
    isCompleted: Boolean(taskItem.isCompleted),
    completedAt: String(taskItem.completedAt || "").trim(),
    isOverdue: Boolean(taskItem.dueDate && taskItem.dueDate < todayDateKey && !taskItem.isCompleted),
    isToday: taskItem.dueDate === todayDateKey && !taskItem.isCompleted
  };
}

function getTasksWithContext(component) {
  return sortTasks(getScopedTasks(component)).map((taskItem) => buildTaskWithContext(component, taskItem));
}

function getSelectedClientTasks(component) {
  const clientProfileStore = getClientProfileStore(component);
  return getTasksWithContext(component).filter((taskItem) => taskItem.clientId === clientProfileStore.selectedClientId);
}

function getClientTaskModalClient(component) {
  const tasksStore = getTasksStore(component);
  const clientProfileStore = getClientProfileStore(component);
  const clientsListStore = getClientsListStore(component);
  const draft = tasksStore.clientTaskDraft || {};
  const clientId = draft.clientId || clientProfileStore.selectedClientId || "";
  return (Array.isArray(clientsListStore.clients) ? clientsListStore.clients : [])
    .find((clientItem) => clientItem.id === clientId) || null;
}

function buildCalendarDays(component, tasks) {
  const tasksStore = getTasksStore(component);
  const monthKey = tasksStore.organizerMonthKey || tasksStore.organizerSelectedDate || getTodayDateKey();
  const monthStartDate = getMonthStartDate(monthKey);
  const startDayOffset = (monthStartDate.getDay() + 6) % 7;
  const gridStartDate = new Date(monthStartDate);
  gridStartDate.setDate(monthStartDate.getDate() - startDayOffset);
  const currentMonthIndex = monthStartDate.getMonth();
  const selectedDateKey = String(tasksStore.organizerSelectedDate || "").trim();
  const todayDateKey = getTodayDateKey();
  const tasksByDate = sortTasks(tasks).reduce((accumulator, taskItem) => {
    if (!accumulator[taskItem.dueDate]) {
      accumulator[taskItem.dueDate] = [];
    }

    accumulator[taskItem.dueDate].push(taskItem);
    return accumulator;
  }, {});

  return Array.from({ length: 42 }, (_, index) => {
    const dayDate = new Date(gridStartDate);
    dayDate.setDate(gridStartDate.getDate() + index);
    const dateKey = formatLocalDateKey(dayDate);
    const dayTasks = tasksByDate[dateKey] || [];

    return {
      dateKey,
      dayNumber: dayDate.getDate(),
      isCurrentMonth: dayDate.getMonth() === currentMonthIndex,
      isToday: dateKey === todayDateKey,
      isSelected: Boolean(tasksStore.isOrganizerDayModalOpen) && dateKey === selectedDateKey,
      tasks: dayTasks,
      visibleTasks: dayTasks.slice(0, 2),
      overflowCount: Math.max(0, dayTasks.length - 2)
    };
  });
}

function getOrganizerSelectedDayTasks(component) {
  const tasksStore = getTasksStore(component);
  const selectedDateKey = tasksStore.organizerSelectedDate || getTodayDateKey();
  return getTasksWithContext(component).filter((taskItem) => taskItem.dueDate === selectedDateKey);
}

function getOrganizerUpcomingTasks(component, limit = 8) {
  const todayDateKey = getTodayDateKey();
  const tasksWithContext = getTasksWithContext(component);
  const activeTasks = tasksWithContext.filter((taskItem) => !taskItem.isCompleted);
  const upcomingTasks = activeTasks.filter((taskItem) => taskItem.dueDate >= todayDateKey);
  return (upcomingTasks.length ? upcomingTasks : activeTasks).slice(0, limit);
}

function getOrganizerTaskSummary(component) {
  const todayDateKey = getTodayDateKey();
  const weekEndDate = parseDateKey(todayDateKey) || new Date();
  weekEndDate.setDate(weekEndDate.getDate() + 7);
  const weekEndDateKey = formatLocalDateKey(weekEndDate);
  const tasksWithContext = getTasksWithContext(component);

  const activeTasks = tasksWithContext.filter((taskItem) => !taskItem.isCompleted);

  return [
    {
      key: "today",
      label: "Сегодня",
      value: activeTasks.filter((taskItem) => taskItem.dueDate === todayDateKey).length
    },
    {
      key: "week",
      label: "На неделе",
      value: activeTasks.filter((taskItem) => taskItem.dueDate >= todayDateKey && taskItem.dueDate <= weekEndDateKey).length
    },
    {
      key: "overdue",
      label: "Просрочено",
      value: activeTasks.filter((taskItem) => taskItem.dueDate < todayDateKey).length
    }
  ];
}

const clientsTasksSelectors = {
  buildCalendarDays,
  getClientTaskModalClient,
  getOrganizerSelectedDayTasks,
  getOrganizerTaskSummary,
  getOrganizerUpcomingTasks,
  getScopedTasks,
  getSelectedClientTasks,
  getTasksWithContext
};

export {
  buildCalendarDays,
  clientsTasksSelectors,
  getClientTaskModalClient,
  getOrganizerSelectedDayTasks,
  getOrganizerTaskSummary,
  getOrganizerUpcomingTasks,
  getScopedTasks,
  getSelectedClientTasks,
  getTasksWithContext
};
