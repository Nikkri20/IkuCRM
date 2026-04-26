import { createStateSlice } from "../../runtime/state-slice-utils.js";

function createClientsDomainStores(dependencies) {
  const {
    APP_CONFIG,
    maxDocumentsPerClient
  } = dependencies;

  const clientsListStore = createStateSlice({
    searchQuery: "",
    regionQuery: "",
    isRegionMenuOpen: false,
    isStatusMenuOpen: false,
    isStatusMenuDropUp: false,
    selectedRegionIdent: "all",
    hoveredRegionIdent: null,
    statusFilter: "all",
    clientsPerPage: APP_CONFIG.clients.perPage,
    clientsPage: 1,
    clientsPageTransitioning: false,
    clients: [],
    regionCatalog: [],
    regionCountsMap: {},
    regionMap: null,
    regionMapSizeKey: "",
    regionMapResizeTimer: null,
    regionMapResizeObserver: null,
    regionMapObservedElement: null,
    regionMapHoverClearTimer: null,
    regionContextAnimating: false,
    regionContextAnimationDirection: "",
    regionContextAnimationTimer: null,
    resizeHandler: null,
    themeChangeHandler: null,
    statusCatalog: {},
    _clientsDerivedCache: null
  });

  const clientProfileStore = createStateSlice({
    selectedClientId: "",
    clientsProfileReturnTransitioning: false,
    clientProfileReturnTab: "clients",
    clientProfileReturnScrollY: 0,
    editingClientId: "",
    clientProfileDraft: {},
    selectedClientAvatarDraft: "",
    isClientProfileStatusMenuOpen: false,
    isClientProfileRegionMenuOpen: false,
    clientProfileDirectory: {}
  });

  const documentsStore = createStateSlice({
    regionCourtDirectory: {},
    regionDocumentDirectory: {},
    clientDocumentDirectory: {},
    expandedCourtIds: [],
    editingCourtId: "",
    courtDrafts: {},
    uploadedRegionDocuments: {},
    uploadedClientDocuments: {},
    pendingDocumentRegionIdent: null,
    pendingClientDocumentClientId: null,
    maxRegionDocuments: maxDocumentsPerClient,
    maxClientDocuments: maxDocumentsPerClient,
    regionDocumentUploadProgress: {},
    regionDocumentUploadTimers: {},
    clientDocumentUploadProgress: {},
    clientDocumentUploadTimers: {}
  });

  const tasksStore = createStateSlice({
    tasks: [],
    activityLog: [],
    isClientTaskModalOpen: false,
    editingClientTaskId: "",
    clientTaskDraft: {
      id: "",
      clientId: "",
      title: "",
      description: "",
      dueDate: "",
      attachments: []
    },
    organizerMonthKey: "",
    organizerSelectedDate: "",
    isOrganizerDayModalOpen: false
  });

  const createClientStore = createStateSlice({
    isCreateClientOpen: false,
    isCreateClientRegionMenuOpen: false,
    isCreateClientStatusMenuOpen: false,
    isCreateClientLawyerMenuOpen: false,
    createClientRegionQuery: "",
    createClientDraft: {},
    createClientAvatarDraft: "",
    createClientDocuments: []
  });

  return {
    clientsListStore,
    clientProfileStore,
    documentsStore,
    tasksStore,
    createClientStore
  };
}

export { createClientsDomainStores };
