import { getWorkspaceClientsScrollTop, setWorkspaceClientsScrollTop } from "./workspace-scroll-utils.js";
import { getClientsListStore } from "../clients/clients-store-access.js";
import { getLawyersBoardStore } from "../lawyers/lawyers-store-access.js";

function normalizeWorkspaceTab(tabName, tabs) {
  const normalizedTab = String(tabName || "").trim();
  return Array.isArray(tabs) && tabs.includes(normalizedTab) ? normalizedTab : "clients";
}

function buildWorkspaceNavigationUrl(state, tabs) {
  const normalizedTab = normalizeWorkspaceTab(state?.tab, tabs);
  const url = new URL(window.location.href);
  const selectedClientId = String(state?.selectedClientId || "").trim();
  const clientProfileReturnTab = normalizeWorkspaceTab(state?.clientProfileReturnTab, tabs);
  const openLawyerDetailsId = String(state?.openLawyerDetailsId || "").trim();

  url.searchParams.delete("client");
  url.searchParams.delete("clientReturn");
  url.searchParams.delete("lawyer");

  if (selectedClientId) {
    url.searchParams.set("client", selectedClientId);
    if (clientProfileReturnTab !== "clients") {
      url.searchParams.set("clientReturn", clientProfileReturnTab);
    }
  } else if (normalizedTab === "lawyers" && openLawyerDetailsId) {
    url.searchParams.set("lawyer", openLawyerDetailsId);
  }

  url.hash = normalizedTab === "clients" ? "" : `#${normalizedTab}`;
  return `${url.pathname}${url.search}${url.hash}`;
}

function readWorkspaceNavigationFromLocation(getTabFromHash, tabs) {
  const url = new URL(window.location.href);
  return {
    tab: normalizeWorkspaceTab(getTabFromHash(), tabs),
    selectedClientId: String(url.searchParams.get("client") || "").trim(),
    clientProfileReturnTab: normalizeWorkspaceTab(url.searchParams.get("clientReturn"), tabs),
    openLawyerDetailsId: String(url.searchParams.get("lawyer") || "").trim()
  };
}

function createWorkspaceNavigationFeature(runtime) {
  const {
    APP_CONFIG,
    TAB_TITLES,
    getTabFromHash,
    goToRoute
  } = runtime;

  return {
    initWorkspaceNavigation() {
      this.syncWorkspaceNavigationFromBrowser(window.history.state, {
        replaceIfMissing: true,
        restoreWorkspaceScroll: false
      });
      this.hashListener = () => this.syncWorkspaceNavigationFromBrowser(window.history.state, { replaceIfMissing: true });
      this.popStateListener = (event) => this.syncWorkspaceNavigationFromBrowser(event.state, { replaceIfMissing: true });
      window.addEventListener("hashchange", this.hashListener);
      window.addEventListener("popstate", this.popStateListener);
    },

    destroyWorkspaceNavigation() {
      if (this.hashListener) {
        window.removeEventListener("hashchange", this.hashListener);
      }
      if (this.popStateListener) {
        window.removeEventListener("popstate", this.popStateListener);
      }
      this.hashListener = null;
      this.popStateListener = null;
    },

    getCurrentWorkspaceNavigationState(stateOverrides = {}) {
      const nextTab = normalizeWorkspaceTab(stateOverrides.tab || this.currentTab, APP_CONFIG.tabs);
      const nextSelectedClientId = String(
        Object.prototype.hasOwnProperty.call(stateOverrides, "selectedClientId")
          ? stateOverrides.selectedClientId
          : this.selectedClientId
      ).trim();
      const nextReturnTab = normalizeWorkspaceTab(
        Object.prototype.hasOwnProperty.call(stateOverrides, "clientProfileReturnTab")
          ? stateOverrides.clientProfileReturnTab
          : this.clientProfileReturnTab,
        APP_CONFIG.tabs
      );
      const nextLawyerDetailsId = String(
        Object.prototype.hasOwnProperty.call(stateOverrides, "openLawyerDetailsId")
          ? stateOverrides.openLawyerDetailsId
          : this.openLawyerDetailsId
      ).trim();
      const nextWorkspaceScrollY = Number.isFinite(stateOverrides.workspaceScrollY)
        ? stateOverrides.workspaceScrollY
        : getWorkspaceClientsScrollTop();
      const nextClientProfileReturnScrollY = Number.isFinite(stateOverrides.clientProfileReturnScrollY)
        ? stateOverrides.clientProfileReturnScrollY
        : (Number.isFinite(this.clientProfileReturnScrollY) ? this.clientProfileReturnScrollY : 0);

      return {
        workspaceNavigation: true,
        tab: nextTab,
        selectedClientId: nextSelectedClientId,
        clientProfileReturnTab: nextSelectedClientId ? nextReturnTab : "clients",
        clientProfileReturnScrollY: nextSelectedClientId ? nextClientProfileReturnScrollY : 0,
        openLawyerDetailsId: nextSelectedClientId ? "" : nextLawyerDetailsId,
        workspaceScrollY: nextSelectedClientId ? 0 : nextWorkspaceScrollY
      };
    },

    commitWorkspaceNavigationState(options = {}) {
      const replace = Boolean(options.replace);
      const nextState = this.getCurrentWorkspaceNavigationState(options.stateOverrides || {});
      const nextUrl = buildWorkspaceNavigationUrl(nextState, APP_CONFIG.tabs);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const currentState = window.history.state || {};

      const isSameState = currentState.workspaceNavigation
        && currentState.tab === nextState.tab
        && currentState.selectedClientId === nextState.selectedClientId
        && currentState.clientProfileReturnTab === nextState.clientProfileReturnTab
        && currentState.clientProfileReturnScrollY === nextState.clientProfileReturnScrollY
        && currentState.openLawyerDetailsId === nextState.openLawyerDetailsId
        && currentState.workspaceScrollY === nextState.workspaceScrollY;

      if (!replace && currentUrl === nextUrl && isSameState) {
        return;
      }

      window.history[replace ? "replaceState" : "pushState"](nextState, "", nextUrl);
    },

    syncWorkspaceNavigationFromBrowser(browserState = window.history.state, options = {}) {
      const shouldRestoreWorkspaceScroll = options.restoreWorkspaceScroll !== false;
      const locationState = readWorkspaceNavigationFromLocation(getTabFromHash, APP_CONFIG.tabs);
      const previousTab = this.currentTab;
      const previousSelectedClientId = this.selectedClientId || "";
      const clientsListStore = getClientsListStore(this);
      const lawyersBoardStore = getLawyersBoardStore(this);
      const availableClients = Array.isArray(clientsListStore.clients) && clientsListStore.clients.length
        ? clientsListStore.clients
        : [];
      const availableLawyers = Array.isArray(lawyersBoardStore.lawyers) && lawyersBoardStore.lawyers.length
        ? lawyersBoardStore.lawyers
        : (Array.isArray(this.lawyers) ? this.lawyers : []);
      const nextSelectedClientId = availableClients.some((client) => client.id === locationState.selectedClientId)
        ? locationState.selectedClientId
        : "";
      const nextLawyerDetailsId = availableLawyers.some((lawyer) => lawyer.id === locationState.openLawyerDetailsId)
        ? locationState.openLawyerDetailsId
        : "";

      this.currentTab = locationState.tab;
      this.selectedClientId = nextSelectedClientId;
      this.clientProfileReturnTab = nextSelectedClientId ? locationState.clientProfileReturnTab : "clients";
      this.clientProfileReturnScrollY = Number.isFinite(browserState?.clientProfileReturnScrollY)
        ? browserState.clientProfileReturnScrollY
        : 0;
      this.openLawyerDetailsId = this.currentTab === "lawyers" && !nextSelectedClientId
        ? nextLawyerDetailsId
        : "";

      if (!nextSelectedClientId) {
        this.pendingClientDocumentClientId = null;
      }

      document.title = TAB_TITLES[this.currentTab] || TAB_TITLES.clients;
      this.handleTabTransition(previousTab);

      if (previousSelectedClientId && !nextSelectedClientId) {
        if (this.currentTab === "lawyers") {
          this.restorePreservedLawyersBoardUiState?.();
          if (!this.openLawyerDetailsId) {
            this.openLawyerDetailsId = nextLawyerDetailsId;
          }
        } else {
          this.clearPreservedLawyersBoardUiState?.();
        }
      }

      this.$nextTick?.(() => {
        const nextScrollY = nextSelectedClientId
          ? 0
          : (
              shouldRestoreWorkspaceScroll && Number.isFinite(browserState?.workspaceScrollY)
                ? browserState.workspaceScrollY
                : 0
            );
        setWorkspaceClientsScrollTop(nextScrollY);
      });

      if (options.replaceIfMissing && !browserState?.workspaceNavigation) {
        this.commitWorkspaceNavigationState({
          replace: true,
          stateOverrides: shouldRestoreWorkspaceScroll ? {} : { workspaceScrollY: 0 }
        });
      }
    },

    syncTabWithHash() {
      this.syncWorkspaceNavigationFromBrowser(window.history.state, { replaceIfMissing: true });
    },

    goToTab(tabName, navigationOptions = {}) {
      const previousTab = this.currentTab;
      const normalizedTab = normalizeWorkspaceTab(tabName, APP_CONFIG.tabs);
      this.resetClientsPagination?.();
      this.currentTab = normalizedTab;
      document.title = TAB_TITLES[this.currentTab] || TAB_TITLES.clients;
      this.handleTabTransition(previousTab);

      if (
        window.location.pathname.endsWith("/clients.html") ||
        window.location.pathname.endsWith("\\clients.html") ||
        window.location.pathname.toLowerCase().endsWith("clients.html") ||
        window.location.pathname.endsWith("/organizer.html") ||
        window.location.pathname.endsWith("\\organizer.html") ||
        window.location.pathname.toLowerCase().endsWith("organizer.html")
      ) {
        const isOrganizerAlias = (
          window.location.pathname.endsWith("/organizer.html") ||
          window.location.pathname.endsWith("\\organizer.html") ||
          window.location.pathname.toLowerCase().endsWith("organizer.html")
        );

        if (isOrganizerAlias && normalizedTab !== "organizer") {
          goToRoute(APP_CONFIG.routes[normalizedTab] || APP_CONFIG.routes.clients);
          return;
        }
        if (previousTab === normalizedTab && !this.selectedClientId && !this.openLawyerDetailsId && !navigationOptions.forceHistoryEntry) {
          this.commitWorkspaceNavigationState({
            replace: true,
            stateOverrides: navigationOptions.stateOverrides || {}
          });
          return;
        }

        this.commitWorkspaceNavigationState({
          replace: Boolean(navigationOptions.replace),
          stateOverrides: navigationOptions.stateOverrides || {}
        });
        return;
      }

      goToRoute(APP_CONFIG.routes[normalizedTab] || APP_CONFIG.routes.clients);
    },

    activateSidebarTab(tabName) {
      if (this.isClientProfileVisible && this.clientProfileReturnTab === "lawyers" && tabName === "lawyers") {
        this.closeClientProfile?.();
        return;
      }

      if (this.isClientProfileVisible && this.clientProfileReturnTab === "lawyers" && tabName !== "lawyers") {
        this.clearPreservedLawyersBoardUiState?.();
      }

      if (tabName === "organizer" || tabName === "clients" || tabName === "lawyers") {
        this.closeClientLawyerMenu?.();
        this.closeClientTaskModal?.();
        this.closeClientProfileStatusMenu?.();
        this.cancelClientProfileEdit?.();
        this.selectedClientId = "";
        this.pendingClientDocumentClientId = null;
        this.clientProfileReturnTab = "clients";
        this.clientProfileReturnScrollY = 0;
      }

      this.goToTab(tabName);
    }
  };
}

export {
  buildWorkspaceNavigationUrl,
  createWorkspaceNavigationFeature,
  normalizeWorkspaceTab,
  readWorkspaceNavigationFromLocation
};
