import {
  formatDateLabel,
  formatLocalDateKey,
  formatMonthLabel,
  getMonthStartDate,
  getTaskWeekdayLabels,
  getTodayDateKey,
  shiftMonth
} from "./clients-tasks-shared.js";
import {
  buildCalendarDays,
  getOrganizerSelectedDayTasks,
  getOrganizerTaskSummary,
  getOrganizerUpcomingTasks,
  getSelectedClientTasks,
  getTasksWithContext
} from "./clients-tasks-selectors.js";
import { getTasksStateOwner, getTasksStore } from "./clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";

function createClientsOrganizerController() {
  return {
    get taskWeekdayLabels() {
      return getTaskWeekdayLabels();
    },

    get tasksWithContext() {
      return getTasksWithContext(this);
    },

    get selectedClientTasks() {
      return getSelectedClientTasks(this);
    },

    get organizerMonthLabel() {
      const tasksStore = getTasksStore(this);
      return formatMonthLabel(tasksStore.organizerMonthKey || tasksStore.organizerSelectedDate || getTodayDateKey());
    },

    get organizerCalendarDays() {
      return buildCalendarDays(this, this.tasksWithContext);
    },

    get organizerSelectedDateLabel() {
      const tasksStore = getTasksStore(this);
      return formatDateLabel(tasksStore.organizerSelectedDate || getTodayDateKey());
    },

    get organizerSelectedDayTasks() {
      return getOrganizerSelectedDayTasks(this);
    },

    get organizerUpcomingTasks() {
      return getOrganizerUpcomingTasks(this);
    },

    get organizerTaskSummary() {
      return getOrganizerTaskSummary(this);
    },

    previousOrganizerMonth() {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const nextMonthKey = shiftMonth(
        tasksStore.organizerMonthKey || tasksStore.organizerSelectedDate || getTodayDateKey(),
        -1
      );
      syncStateSliceValue(tasksStore, tasksStateOwner, "organizerMonthKey", nextMonthKey);
      syncStateSliceValue(tasksStore, tasksStateOwner, "organizerSelectedDate", nextMonthKey);
    },

    nextOrganizerMonth() {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const nextMonthKey = shiftMonth(
        tasksStore.organizerMonthKey || tasksStore.organizerSelectedDate || getTodayDateKey(),
        1
      );
      syncStateSliceValue(tasksStore, tasksStateOwner, "organizerMonthKey", nextMonthKey);
      syncStateSliceValue(tasksStore, tasksStateOwner, "organizerSelectedDate", nextMonthKey);
    },

    selectOrganizerDate(dateKey) {
      const normalizedDateKey = String(dateKey || "").trim();
      if (!normalizedDateKey) {
        return;
      }

      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      syncStateSliceValue(tasksStore, tasksStateOwner, "organizerSelectedDate", normalizedDateKey);
      syncStateSliceValue(
        tasksStore,
        tasksStateOwner,
        "organizerMonthKey",
        formatLocalDateKey(getMonthStartDate(normalizedDateKey))
      );
      syncStateSliceValue(tasksStore, tasksStateOwner, "isOrganizerDayModalOpen", true);
    },

    closeOrganizerDayModal() {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      syncStateSliceValue(tasksStore, tasksStateOwner, "isOrganizerDayModalOpen", false);

    },

    openOrganizerTaskClientProfile(clientId) {
      const normalizedClientId = String(clientId || "").trim();
      if (!normalizedClientId) {
        return;
      }

      this.closeOrganizerDayModal();
      if (this.currentTab !== "clients") {
        const previousTab = this.currentTab;
        this.currentTab = "clients";
        this.handleTabTransition?.(previousTab);
      }
      this.openClientProfile?.(normalizedClientId, { tab: "organizer", scrollY: 0 });
    }
  };
}

const clientsOrganizerController = {
  createClientsOrganizerController
};

export { clientsOrganizerController, createClientsOrganizerController };
