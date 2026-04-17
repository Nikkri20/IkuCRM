import { createAccountFeature } from "../account/account-feature.js";
import { createClientsFeature } from "../clients/clients-feature.js";
import { getClientsListStore } from "../clients/clients-store-access.js";
import { createLawyersFeature } from "../lawyers/lawyers-feature.js";
import { defineStateSliceAliases, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { createWorkspaceActivityHistoryFeature } from "./workspace-activity-history-feature.js";
import { createWorkspaceNavigationFeature } from "./workspace-navigation-feature.js";
import { createWorkspaceShellStore } from "./workspace-shell-store.js";

const NAVIGATION_ITEMS = [
  {
    tab: "organizer",
    label: "Органайзер",
    icon: "../assets/icons/organizer.svg"
  },
  {
    tab: "clients",
    label: "Клиенты",
    icon: "../assets/icons/clients.svg"
  },
  {
    tab: "lawyers",
    label: "Юристы",
    icon: "../assets/icons/lawyers.svg"
  }
];

function defineFeature(target, feature) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(feature));
}

function resolveWorkspaceBootstrap(bootstrapData, initialAccount) {
  const normalized = bootstrapData && typeof bootstrapData === "object"
    ? bootstrapData
    : {};

  return {
    account: {
      ...initialAccount,
      ...(normalized.account || {})
    },
    workspace: normalized.workspace || {},
    clientStatuses: normalized.clientStatuses || {},
    lawyers: Array.isArray(normalized.lawyers) ? normalized.lawyers : [],
    regionCourtDirectory: normalized.regionCourtDirectory || {},
    regionDocumentDirectory: normalized.regionDocumentDirectory || {},
    clientProfileDirectory: normalized.clientProfileDirectory || {},
    clientDocumentDirectory: normalized.clientDocumentDirectory || {},
    tasks: Array.isArray(normalized.tasks) ? normalized.tasks : [],
    activityLog: Array.isArray(normalized.activityLog) ? normalized.activityLog : [],
    clients: Array.isArray(normalized.clients) ? normalized.clients : []
  };
}

function createWorkspacePage(repositories, runtime) {
  const {
    getApiErrorMessage,
    getTabFromHash
  } = runtime;

  return function workspacePageFactory() {
    const initialAccount = {
      name: "",
      role: "",
      email: "",
      avatarUrl: "",
      assignedRegionIdent: "",
      assignedRegionName: ""
    };

    const workspaceShellStore = createWorkspaceShellStore({
      currentTab: getTabFromHash(),
      workspaceRepository: repositories.workspaceRepository
    });

    const state = {
      workspaceShellStore,
      currentTab: workspaceShellStore.currentTab,
      tabContent: workspaceShellStore.tabContent,
      hashListener: workspaceShellStore.hashListener,
      popStateListener: workspaceShellStore.popStateListener,
      clientsTabRenderFrame: workspaceShellStore.clientsTabRenderFrame,
      clientsTabRenderTimer: workspaceShellStore.clientsTabRenderTimer,
      workspaceRepository: workspaceShellStore.workspaceRepository,
      isWorkspaceLoading: workspaceShellStore.isWorkspaceLoading,
      workspaceLoadError: workspaceShellStore.workspaceLoadError,

      async loadWorkspaceBootstrap() {
        this.isWorkspaceLoading = true;
        this.workspaceLoadError = "";

        try {
          const bootstrapData = await repositories.workspaceRepository.getBootstrapData();
          const resolvedBootstrap = resolveWorkspaceBootstrap(bootstrapData, initialAccount);

          this.account = resolvedBootstrap.account;
          this.avatarDraft = resolvedBootstrap.account.avatarUrl || "";
          this.tabContent = resolvedBootstrap.workspace;
          this.initClientsFeature?.({
            ...bootstrapData,
            ...resolvedBootstrap
          });
          this.initLawyersFeature?.({
            ...bootstrapData,
            ...resolvedBootstrap
          });
          this.initAccountFeature?.();
          return true;
        } catch (error) {
          this.workspaceLoadError = getApiErrorMessage(
            error,
            "Не удалось загрузить рабочее пространство. Попробуйте снова."
          );
          return false;
        } finally {
          this.isWorkspaceLoading = false;
        }
      },

      async init() {
        await this.loadWorkspaceBootstrap();
        this.initWorkspaceNavigation?.();
      },

      async retryWorkspaceBootstrap() {
        const didLoad = await this.loadWorkspaceBootstrap();

        if (didLoad) {
          this.handleTabTransition(this.currentTab);
        }
      },

      destroy() {
        this.destroyClientsFeature?.();
        if (this.clientsTabRenderFrame) {
          window.cancelAnimationFrame(this.clientsTabRenderFrame);
        }
        if (this.clientsTabRenderTimer) {
          window.clearTimeout(this.clientsTabRenderTimer);
        }
        this.destroyWorkspaceNavigation?.();
      },

      scheduleClientsTabRender() {
        if (this.clientsTabRenderFrame) {
          window.cancelAnimationFrame(this.clientsTabRenderFrame);
        }
        if (this.clientsTabRenderTimer) {
          window.clearTimeout(this.clientsTabRenderTimer);
        }

        this.clientsTabRenderFrame = window.requestAnimationFrame(() => {
          this.clientsTabRenderFrame = window.requestAnimationFrame(() => {
            this.clientsTabRenderFrame = null;
            this.renderRegionMap?.();
          });
        });

        this.clientsTabRenderTimer = window.setTimeout(() => {
          this.clientsTabRenderTimer = null;
          const clientsListStore = getClientsListStore(this);
          const mapContainer = document.getElementById("clients-region-map");
          const hasRenderedMap = Boolean(
            clientsListStore.regionMap
            && clientsListStore.regionMapSizeKey
            && mapContainer
            && mapContainer.childElementCount > 0
          );

          if (this.currentTab !== "clients" || this.selectedClientId || hasRenderedMap) {
            return;
          }

          this.invalidateRegionMapCache?.();
          this.renderRegionMap?.();
        }, 140);
      },

      handleTabTransition(previousTab) {
        if (previousTab === "clients" && this.currentTab !== "clients") {
          this.disconnectRegionMapObserver?.();
          this.invalidateRegionMapCache?.();
        }

        if (previousTab === "lawyers" && this.currentTab !== "lawyers") {
          this.resetLawyersBoardUiState?.();
        }

        if (this.currentTab === "clients" && !this.selectedClientId) {
          this.$nextTick(() => this.scheduleClientsTabRender());
        }

        if (this.currentTab === "lawyers") {
          this.normalizeLawyersBoardOrder?.();
        }
      },

      getWorkspaceDataSnapshot() {
        const clientsListStore = getClientsListStore(this);
        return {
          account: this.account,
          clients: clientsListStore.clients,
          lawyers: this.lawyers,
          regionCourtDirectory: this.regionCourtDirectory,
          regionDocumentDirectory: this.regionDocumentDirectory,
          clientProfileDirectory: this.clientProfileDirectory,
          clientDocumentDirectory: this.clientDocumentDirectory,
          tasks: this.tasks,
          activityLog: this.activityLog,
          uploadedRegionDocuments: this.uploadedRegionDocuments,
          uploadedClientDocuments: this.uploadedClientDocuments
        };
      },

      async commitWorkspaceMutation(methodName, payload) {
        const patch = await this.workspaceRepository?.[methodName]?.(
          this.getWorkspaceDataSnapshot?.() || {},
          payload
        );

        this.applyWorkspaceDataPatch?.(patch);
        return patch || {};
      },

      applyWorkspaceDataPatch(patch) {
        if (!patch || typeof patch !== "object") {
          return;
        }

        const sliceByKey = {
          clients: this.clientsListStore,
          regionCourtDirectory: this.documentsStore,
          regionDocumentDirectory: this.documentsStore,
          clientProfileDirectory: this.clientProfileStore,
          clientDocumentDirectory: this.documentsStore,
          tasks: this.tasksStore,
          activityLog: this.tasksStore,
          uploadedRegionDocuments: this.documentsStore,
          uploadedClientDocuments: this.documentsStore,
          lawyers: this.lawyersBoardStore,
          isLawyersBoardOrderDirty: this.lawyersBoardStore
        };

        const patchKeys = [
          "account",
          "clients",
          "lawyers",
          "regionCourtDirectory",
          "regionDocumentDirectory",
          "clientProfileDirectory",
          "clientDocumentDirectory",
          "tasks",
          "activityLog",
          "uploadedRegionDocuments",
          "uploadedClientDocuments",
          "isLawyersBoardOrderDirty"
        ];

        patchKeys.forEach((key) => {
          if (Object.prototype.hasOwnProperty.call(patch, key)) {
            syncStateSliceValue(sliceByKey[key], this, key, patch[key]);
          }
        });
      },

      get currentContent() {
        return this.tabContent[this.currentTab] || this.tabContent.clients || {};
      },

      get navigationItems() {
        return NAVIGATION_ITEMS;
      },

      get navigationTab() {
        if (this.isClientProfileVisible && this.clientProfileReturnTab === "lawyers") {
          return "lawyers";
        }

        return this.currentTab;
      },

      get isClientsTab() {
        return this.currentTab === "clients";
      },

      get isOrganizerTab() {
        return this.currentTab === "organizer";
      },

      async saveAccount() {
        await this.saveAccountSettings?.();
        this.syncRegionMapSelection?.();
      }
    };

    defineStateSliceAliases(workspaceShellStore, state, [
      "currentTab",
      "tabContent",
      "hashListener",
      "popStateListener",
      "clientsTabRenderFrame",
      "clientsTabRenderTimer",
      "workspaceRepository",
      "isWorkspaceLoading",
      "workspaceLoadError"
    ]);

    defineFeature(state, createAccountFeature(runtime, initialAccount));
    defineFeature(state, createClientsFeature(runtime));
    defineFeature(state, createLawyersFeature(runtime));
    defineFeature(state, createWorkspaceNavigationFeature(runtime));
    defineFeature(state, createWorkspaceActivityHistoryFeature());

    return state;
  };
}

const workspaceFeatureApi = {
  createWorkspacePage
};

export {
  createWorkspacePage,
  workspaceFeatureApi
};


