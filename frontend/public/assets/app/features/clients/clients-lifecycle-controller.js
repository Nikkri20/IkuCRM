import { getEmptyTaskDraft, getTodayDateKey } from "./clients-tasks-shared.js";
import { syncStateSlicePatch, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import {
  getClientProfileStateOwner,
  getClientProfileStore,
  getClientsListStateOwner,
  getClientsListStore,
  getDocumentsStateOwner,
  getDocumentsStore,
  getTasksStateOwner,
  getTasksStore
} from "./clients-store-access.js";

function createClientsLifecycleController(dependencies) {
  const {
    clientsMapController,
    clientsSelectors,
    regionMapFeature
  } = dependencies;

  return {
    initClientsFeature(bootstrapData) {
      const mapData = regionMapFeature.getRussiaRegionsData();
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      const clientProfileStore = getClientProfileStore(this);
      const clientProfileStateOwner = getClientProfileStateOwner(this);
      const documentsStore = getDocumentsStore(this);
      const documentsStateOwner = getDocumentsStateOwner(this);
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const clients = Array.isArray(bootstrapData.clients) ? bootstrapData.clients : [];

      syncStateSlicePatch(clientsListStore, clientsListStateOwner, {
        clients,
        regionCatalog: clientsSelectors.buildRegionCatalog(clients, mapData.regions),
        statusCatalog: bootstrapData.clientStatuses || {}
      });
      clientsListStore._clientsDerivedCache = null;
      clientsListStateOwner._clientsDerivedCache = null;

      syncStateSlicePatch(clientProfileStore, clientProfileStateOwner, {
        selectedClientId: "",
        clientProfileReturnTab: "clients",
        clientProfileReturnScrollY: 0,
        editingClientId: "",
        clientProfileDraft: {},
        selectedClientAvatarDraft: "",
        isClientProfileStatusMenuOpen: false,
        clientProfileDirectory: bootstrapData.clientProfileDirectory || {}
      });

      syncStateSlicePatch(documentsStore, documentsStateOwner, {
        regionCourtDirectory: bootstrapData.regionCourtDirectory || {},
        regionDocumentDirectory: bootstrapData.regionDocumentDirectory || {},
        clientDocumentDirectory: bootstrapData.clientDocumentDirectory || {},
        uploadedRegionDocuments: {},
        uploadedClientDocuments: {},
        pendingDocumentRegionIdent: null,
        pendingClientDocumentClientId: null
      });

      syncStateSlicePatch(tasksStore, tasksStateOwner, {
        tasks: Array.isArray(bootstrapData.tasks) ? bootstrapData.tasks : [],
        activityLog: Array.isArray(bootstrapData.activityLog) ? bootstrapData.activityLog : [],
        isClientTaskModalOpen: false,
        editingClientTaskId: "",
        clientTaskDraft: getEmptyTaskDraft(),
        organizerSelectedDate: getTodayDateKey(),
        organizerMonthKey: getTodayDateKey()
      });

      this.applyAccountRegionScope();
      this.refreshClientsDerivedState();

      const nextResizeHandler = () => {
        window.clearTimeout(clientsListStore.regionMapResizeTimer);
        clientsListStore.regionMapResizeTimer = window.setTimeout(() => {
          this.renderRegionMap();
        }, 120);
      };

      const nextThemeChangeHandler = () => {
        if (clientsListStore.regionMap && clientsListStore.regionMap.regions) {
          this.syncRegionMapSelection();
        }
      };

      clientsListStore.resizeHandler = nextResizeHandler;
      clientsListStore.themeChangeHandler = nextThemeChangeHandler;

      window.addEventListener("resize", nextResizeHandler);
      document.addEventListener("iku:theme-change", nextThemeChangeHandler);
      this.scheduleRegionInspectorTitleCleanup();
    },

    destroyClientsFeature() {
      const clientsListStore = getClientsListStore(this);
      const documentsStore = getDocumentsStore(this);
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);

      window.clearTimeout(clientsListStore.regionMapResizeTimer);
      window.clearTimeout(clientsListStore.regionMapHoverClearTimer);
      Object.values(documentsStore.regionDocumentUploadTimers || {}).forEach((timerId) => window.clearInterval(timerId));
      Object.values(documentsStore.clientDocumentUploadTimers || {}).forEach((timerId) => window.clearInterval(timerId));
      clientsMapController.disconnectRegionMapObserver(this);
      clientsListStore.regionMap = null;
      clientsListStore.regionMapSizeKey = "";
      clientsListStore.regionMapResizeObserver = null;
      clientsListStore.regionMapObservedElement = null;
      clientsListStore.regionMapResizeTimer = null;
      clientsListStore.regionMapHoverClearTimer = null;
      syncStateSlicePatch(tasksStore, tasksStateOwner, {
        isClientTaskModalOpen: false,
        editingClientTaskId: ""
      });

      if (clientsListStore.resizeHandler) {
        window.removeEventListener("resize", clientsListStore.resizeHandler);
      }

      if (clientsListStore.themeChangeHandler) {
        document.removeEventListener("iku:theme-change", clientsListStore.themeChangeHandler);
      }
    },

    refreshClientsDerivedState() {
      const clientsListStore = getClientsListStore(this);
      syncStateSliceValue(
        clientsListStore,
        getClientsListStateOwner(this),
        "regionCountsMap",
        regionMapFeature.createRegionCountMap(clientsListStore.clients)
      );
    },

    applyAccountRegionScope() {
      const clientsListStore = getClientsListStore(this);
      const assignedRegionIdent = this.account?.assignedRegionIdent;

      if (!assignedRegionIdent) {
        return;
      }

      if (!clientsListStore.regionCatalog.some((region) => region.ident === assignedRegionIdent)) {
        return;
      }

      syncStateSlicePatch(clientsListStore, getClientsListStateOwner(this), {
        selectedRegionIdent: assignedRegionIdent,
        hoveredRegionIdent: null
      });
    },

    renderRegionMap() {
      clientsMapController.ensureRegionMapRender({
        containerId: "clients-region-map",
        isClientsTab: Boolean(document.getElementById("clients-region-map")),
        mapFeature: regionMapFeature,
        onSelect: (regionIdent) => this.selectRegion(regionIdent),
        onHover: (regionIdent) => this.handleRegionMapHover(regionIdent),
        onHoverClear: (forceImmediate) => this.clearRegionMapHover(forceImmediate),
        state: this
      });
    },

    handleRegionMapHover(regionIdent) {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      window.clearTimeout(clientsListStore.regionMapHoverClearTimer);

      if (!regionIdent || clientsListStore.selectedRegionIdent === regionIdent) {
        this.clearRegionMapHover(true);
        return;
      }

      if (clientsListStore.hoveredRegionIdent === regionIdent) {
        return;
      }

      syncStateSliceValue(clientsListStore, clientsListStateOwner, "hoveredRegionIdent", regionIdent);
      this.syncRegionMapSelection();
    },

    clearRegionMapHover() {
      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      window.clearTimeout(clientsListStore.regionMapHoverClearTimer);

      if (!clientsListStore.hoveredRegionIdent) {
        return;
      }

      syncStateSliceValue(clientsListStore, clientsListStateOwner, "hoveredRegionIdent", null);
      clientsListStore.regionMapHoverClearTimer = null;
      this.syncRegionMapSelection();
    },

    syncRegionMapSelection() {
      clientsMapController.syncRegionMapState(this, regionMapFeature);
    },

    invalidateRegionMapCache() {
      clientsMapController.invalidateRegionMapCache(this);
    },

    disconnectRegionMapObserver() {
      clientsMapController.disconnectRegionMapObserver(this);
    }
  };
}

const clientsLifecycleController = {
  createClientsLifecycleController
};

export { clientsLifecycleController, createClientsLifecycleController };
