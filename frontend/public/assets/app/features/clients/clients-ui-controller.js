import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { getClientsListStateOwner, getClientsListStore } from "./clients-store-access.js";

function toggleBooleanField(state, fieldName, onOpen) {
  if (!state[fieldName]) {
    state[fieldName] = true;
    onOpen?.();
    return;
  }

  state[fieldName] = false;
}

function createClientsUiController(dependencies) {
  const {
    APP_CONFIG,
    clamp
  } = dependencies;

  return {
    setClientsPage(pageNumber) {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      const nextPage = clamp(pageNumber, 1, this.totalClientPages);

      if (nextPage === clientsListStore.clientsPage) {
        return;
      }

      syncStateSliceValue(clientsListStore, clientsListStateOwner, "clientsPageTransitioning", true);
      window.setTimeout(() => {
        syncStateSliceValue(clientsListStore, clientsListStateOwner, "clientsPage", nextPage);
        this.$nextTick(() => {
          window.setTimeout(() => {
            syncStateSliceValue(clientsListStore, clientsListStateOwner, "clientsPageTransitioning", false);
          }, APP_CONFIG.clients.transitionInMs);
        });
      }, APP_CONFIG.clients.transitionOutMs);
    },

    resetClientsPagination() {
      syncStateSliceValue(getClientsListStore(this), getClientsListStateOwner(this), "clientsPage", 1);
    },

    toggleRegionMenu() {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      toggleBooleanField(clientsListStore, "isRegionMenuOpen", () => {
        syncStateSliceValue(clientsListStore, clientsListStateOwner, "regionQuery", "");
        this.$nextTick(() => this.$refs.regionSearchInput?.focus());
      });
    },

    closeRegionMenu() {
      syncStateSliceValue(getClientsListStore(this), getClientsListStateOwner(this), "isRegionMenuOpen", false);
    },

    toggleStatusMenu() {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      if (!clientsListStore.isStatusMenuOpen) {
        this.updateStatusMenuDirection();
        syncStateSliceValue(clientsListStore, clientsListStateOwner, "isStatusMenuOpen", true);
        return;
      }

      this.closeStatusMenu();
    },

    closeStatusMenu() {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      syncStateSliceValue(clientsListStore, clientsListStateOwner, "isStatusMenuOpen", false);
      syncStateSliceValue(clientsListStore, clientsListStateOwner, "isStatusMenuDropUp", false);
    },

    selectStatus(statusValue) {
      syncStateSliceValue(getClientsListStore(this), getClientsListStateOwner(this), "statusFilter", statusValue);
      this.resetClientsPagination();
      this.closeStatusMenu();
    },

    updateStatusMenuDirection() {
      const clientsListStore = getClientsListStore(this);
      const trigger = this.$refs.statusMenuTrigger;

      if (!trigger) {
        syncStateSliceValue(clientsListStore, getClientsListStateOwner(this), "isStatusMenuDropUp", false);
        return;
      }

      const triggerRect = trigger.getBoundingClientRect();
      const optionCount = Math.max(1, this.statusOptions.length);
      const dropdownHeight = Math.min(360, 24 + (optionCount * 42));
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
      const spaceBelow = viewportHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;

      syncStateSliceValue(
        clientsListStore,
        getClientsListStateOwner(this),
        "isStatusMenuDropUp",
        dropdownHeight > spaceBelow && spaceAbove > spaceBelow
      );
    },

    goToPreviousClientsPage() {
      this.setClientsPage(getClientsListStore(this).clientsPage - 1);
    },

    goToNextClientsPage() {
      this.setClientsPage(getClientsListStore(this).clientsPage + 1);
    }
  };
}

const clientsUiController = {
  createClientsUiController
};

export { clientsUiController, createClientsUiController };
