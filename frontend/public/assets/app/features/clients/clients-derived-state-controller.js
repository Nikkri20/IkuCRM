import {
  getClientProfileStore,
  getClientsListStore,
  getClientsListStateOwner,
  getCreateClientStore,
  getDocumentsStore,
  getTasksStore
} from "./clients-store-access.js";
import { formatDateLabel, getTodayDateKey, sortTasks } from "./clients-tasks-shared.js";

function getClientsDerivedCache(state) {
  const cacheOwner = getClientsListStateOwner(state);

  if (!cacheOwner._clientsDerivedCache) {
    cacheOwner._clientsDerivedCache = {
      statusCatalogRef: null,
      statusOptions: [],
      sortedRegionCatalogRef: null,
      sortedRegionCountsRef: null,
      sortedRegionOptions: [],
      filteredRegionOptionsSource: null,
      filteredRegionQuery: "",
      filteredRegionOptions: [],
      selectedRegionOptionsSource: null,
      selectedRegionIdent: "",
      selectedRegionOption: null,
      filteredClientsSource: null,
      filteredClientsSearchQuery: "",
      filteredClientsRegionIdent: "",
      filteredClientsStatusFilter: "",
      filteredClientsTasksSource: null,
      filteredClientsTodayDateKey: "",
      filteredClients: [],
      paginatedClientsSource: null,
      paginatedClientsPage: 0,
      paginatedClientsPerPage: 0,
      paginatedClients: [],
      selectedClientSource: null,
      selectedClientId: "",
      selectedClient: null,
      selectedClientProfileSource: null,
      selectedClientProfileDirectoryRef: null,
      selectedClientProfileStatusCatalogRef: null,
      selectedClientProfile: null,
      selectedClientDocumentsId: "",
      selectedClientDocumentDirectoryRef: null,
      selectedClientUploadedDocumentsRef: null,
      selectedClientDocuments: [],
      createClientFilteredRegionsSource: null,
      createClientFilteredRegionsQuery: "",
      createClientFilteredRegions: [],
      regionPanelGroupsSource: null,
      regionPanelGroupsIdent: "",
      regionPanelGroupsCourtDirectoryRef: null,
      regionPanelGroups: [],
      regionDocumentGroupsSource: null,
      regionDocumentGroupsIdent: "",
      regionDocumentGroupsDirectoryRef: null,
      regionDocumentGroupsUploadedRef: null,
      regionDocumentGroups: []
    };
  }

  return cacheOwner._clientsDerivedCache;
}

function getStatusOptions(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);

  if (cache.statusCatalogRef === clientsListStore.statusCatalog) {
    return cache.statusOptions;
  }

  cache.statusCatalogRef = clientsListStore.statusCatalog;
  cache.statusOptions = clientsSelectors.buildStatusOptions(clientsListStore.statusCatalog);

  return cache.statusOptions;
}

function getSortedRegionOptions(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);

  if (
    cache.sortedRegionCatalogRef === clientsListStore.regionCatalog
    && cache.sortedRegionCountsRef === clientsListStore.regionCountsMap
  ) {
    return cache.sortedRegionOptions;
  }

  cache.sortedRegionCatalogRef = clientsListStore.regionCatalog;
  cache.sortedRegionCountsRef = clientsListStore.regionCountsMap;
  cache.sortedRegionOptions = clientsSelectors.getSortedRegionOptions(
    clientsListStore.regionCatalog,
    clientsListStore.regionCountsMap
  );

  return cache.sortedRegionOptions;
}

function getFilteredRegionOptions(state, clientsSelectors, normalizeSearchValue) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);
  const sortedRegionOptions = getSortedRegionOptions(state, clientsSelectors);
  const regionQuery = clientsListStore.regionQuery || "";

  if (
    cache.filteredRegionOptionsSource === sortedRegionOptions
    && cache.filteredRegionQuery === regionQuery
  ) {
    return cache.filteredRegionOptions;
  }

  cache.filteredRegionOptionsSource = sortedRegionOptions;
  cache.filteredRegionQuery = regionQuery;
  cache.filteredRegionOptions = clientsSelectors.getFilteredRegionOptions(
    sortedRegionOptions,
    regionQuery,
    normalizeSearchValue
  );

  return cache.filteredRegionOptions;
}

function getSelectedRegionOption(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);
  const sortedRegionOptions = getSortedRegionOptions(state, clientsSelectors);
  const selectedRegionIdent = clientsListStore.selectedRegionIdent;

  if (
    cache.selectedRegionOptionsSource === sortedRegionOptions
    && cache.selectedRegionIdent === selectedRegionIdent
  ) {
    return cache.selectedRegionOption;
  }

  cache.selectedRegionOptionsSource = sortedRegionOptions;
  cache.selectedRegionIdent = selectedRegionIdent;
  cache.selectedRegionOption = clientsSelectors.getSelectedRegionOption(sortedRegionOptions, selectedRegionIdent);

  return cache.selectedRegionOption;
}

function buildNearestClientEvent(clientId, tasks, todayDateKey) {
  const clientTasks = sortTasks(tasks).filter((taskItem) =>
    taskItem
    && taskItem.clientId === clientId
    && taskItem.dueDate
    && !taskItem.isCompleted
  );

  if (!clientTasks.length) {
    return null;
  }

  const upcomingTask = clientTasks.find((taskItem) => taskItem.dueDate >= todayDateKey);
  const overdueTasks = clientTasks.filter((taskItem) => taskItem.dueDate < todayDateKey);
  const nearestTask = upcomingTask || overdueTasks[overdueTasks.length - 1] || null;

  if (!nearestTask) {
    return null;
  }

  return {
    dueDate: nearestTask.dueDate,
    dateLabel: formatDateLabel(nearestTask.dueDate),
    sortGroup: nearestTask.dueDate >= todayDateKey ? 0 : 1,
    title: String(nearestTask.title || "Задача").trim() || "Задача"
  };
}

function compareClientNearestEvents(left, right) {
  const leftEvent = left.nearestEvent;
  const rightEvent = right.nearestEvent;
  const leftGroup = leftEvent ? leftEvent.sortGroup : 2;
  const rightGroup = rightEvent ? rightEvent.sortGroup : 2;

  if (leftGroup !== rightGroup) {
    return leftGroup - rightGroup;
  }

  if (leftEvent?.dueDate && rightEvent?.dueDate) {
    const dateComparison = leftGroup === 1
      ? rightEvent.dueDate.localeCompare(leftEvent.dueDate, "ru")
      : leftEvent.dueDate.localeCompare(rightEvent.dueDate, "ru");

    if (dateComparison !== 0) {
      return dateComparison;
    }
  }

  if (leftEvent?.dueDate && !rightEvent?.dueDate) {
    return -1;
  }

  if (!leftEvent?.dueDate && rightEvent?.dueDate) {
    return 1;
  }

  return String(left.fullName || "").localeCompare(String(right.fullName || ""), "ru");
}

function attachNearestEventsToClients(clients, tasks, todayDateKey) {
  return clients
    .map((client) => ({
      ...client,
      nearestEvent: buildNearestClientEvent(client.id, tasks, todayDateKey)
    }))
    .sort(compareClientNearestEvents);
}

function getFilteredClients(state, clientsSelectors, normalizeSearchValue) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);
  const tasksStore = getTasksStore(state);
  const tasks = Array.isArray(tasksStore.tasks) ? tasksStore.tasks : [];
  const todayDateKey = getTodayDateKey();
  const searchQuery = clientsListStore.searchQuery || "";
  const selectedRegionIdent = clientsListStore.selectedRegionIdent;
  const statusFilter = clientsListStore.statusFilter;

  if (
    cache.filteredClientsSource === clientsListStore.clients
    && cache.filteredClientsTasksSource === tasksStore.tasks
    && cache.filteredClientsTodayDateKey === todayDateKey
    && cache.filteredClientsSearchQuery === searchQuery
    && cache.filteredClientsRegionIdent === selectedRegionIdent
    && cache.filteredClientsStatusFilter === statusFilter
  ) {
    return cache.filteredClients;
  }

  cache.filteredClientsSource = clientsListStore.clients;
  cache.filteredClientsTasksSource = tasksStore.tasks;
  cache.filteredClientsTodayDateKey = todayDateKey;
  cache.filteredClientsSearchQuery = searchQuery;
  cache.filteredClientsRegionIdent = selectedRegionIdent;
  cache.filteredClientsStatusFilter = statusFilter;
  cache.filteredClients = attachNearestEventsToClients(
    clientsSelectors.getFilteredClients(clientsListStore.clients, {
      searchQuery,
      selectedRegionIdent,
      statusFilter
    }, normalizeSearchValue),
    tasks,
    todayDateKey
  );

  return cache.filteredClients;
}

function getSelectedClient(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientProfileStore = getClientProfileStore(state);
  const clientsListStore = getClientsListStore(state);

  if (
    cache.selectedClientSource === clientsListStore.clients
    && cache.selectedClientId === clientProfileStore.selectedClientId
  ) {
    return cache.selectedClient;
  }

  cache.selectedClientSource = clientsListStore.clients;
  cache.selectedClientId = clientProfileStore.selectedClientId;
  cache.selectedClient = clientsSelectors.getSelectedClient(clientsListStore.clients, clientProfileStore.selectedClientId);

  return cache.selectedClient;
}

function getSelectedClientProfile(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientProfileStore = getClientProfileStore(state);
  const selectedClient = getSelectedClient(state, clientsSelectors);
  const clientsListStore = getClientsListStore(state);
  const statusCatalog = clientsListStore.statusCatalog;

  if (
    cache.selectedClientProfileSource === selectedClient
    && cache.selectedClientProfileDirectoryRef === clientProfileStore.clientProfileDirectory
    && cache.selectedClientProfileStatusCatalogRef === statusCatalog
  ) {
    return cache.selectedClientProfile;
  }

  cache.selectedClientProfileSource = selectedClient;
  cache.selectedClientProfileDirectoryRef = clientProfileStore.clientProfileDirectory;
  cache.selectedClientProfileStatusCatalogRef = statusCatalog;
  cache.selectedClientProfile = clientsSelectors.getSelectedClientProfile(
    selectedClient,
    clientProfileStore.clientProfileDirectory,
    statusCatalog
  );

  return cache.selectedClientProfile;
}

function getSelectedClientDocuments(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientProfileStore = getClientProfileStore(state);
  const documentsStore = getDocumentsStore(state);

  if (
    cache.selectedClientDocumentsId === clientProfileStore.selectedClientId
    && cache.selectedClientDocumentDirectoryRef === documentsStore.clientDocumentDirectory
    && cache.selectedClientUploadedDocumentsRef === documentsStore.uploadedClientDocuments
  ) {
    return cache.selectedClientDocuments;
  }

  cache.selectedClientDocumentsId = clientProfileStore.selectedClientId;
  cache.selectedClientDocumentDirectoryRef = documentsStore.clientDocumentDirectory;
  cache.selectedClientUploadedDocumentsRef = documentsStore.uploadedClientDocuments;
  cache.selectedClientDocuments = clientsSelectors.getSelectedClientDocuments(
    clientProfileStore.selectedClientId,
    documentsStore.clientDocumentDirectory,
    documentsStore.uploadedClientDocuments
  );

  return cache.selectedClientDocuments;
}

function getCreateClientFilteredRegionOptions(state, clientsSelectors, normalizeSearchValue) {
  const cache = getClientsDerivedCache(state);
  const sortedRegionOptions = getSortedRegionOptions(state, clientsSelectors);
  const createClientStore = getCreateClientStore(state);
  const createClientRegionQuery = createClientStore.createClientRegionQuery || "";

  if (
    cache.createClientFilteredRegionsSource === sortedRegionOptions
    && cache.createClientFilteredRegionsQuery === createClientRegionQuery
  ) {
    return cache.createClientFilteredRegions;
  }

  cache.createClientFilteredRegionsSource = sortedRegionOptions;
  cache.createClientFilteredRegionsQuery = createClientRegionQuery;
  cache.createClientFilteredRegions = clientsSelectors.getFilteredRegionOptions(
    sortedRegionOptions,
    createClientRegionQuery,
    normalizeSearchValue
  );

  return cache.createClientFilteredRegions;
}

function getRegionPanelGroups(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);
  const documentsStore = getDocumentsStore(state);
  const sortedRegionOptions = getSortedRegionOptions(state, clientsSelectors);
  const selectedRegionIdent = clientsListStore.selectedRegionIdent;

  if (
    cache.regionPanelGroupsSource === sortedRegionOptions
    && cache.regionPanelGroupsIdent === selectedRegionIdent
    && cache.regionPanelGroupsCourtDirectoryRef === documentsStore.regionCourtDirectory
  ) {
    return cache.regionPanelGroups;
  }

  cache.regionPanelGroupsSource = sortedRegionOptions;
  cache.regionPanelGroupsIdent = selectedRegionIdent;
  cache.regionPanelGroupsCourtDirectoryRef = documentsStore.regionCourtDirectory;
  cache.regionPanelGroups = clientsSelectors.getRegionPanelGroups(
    selectedRegionIdent,
    sortedRegionOptions,
    documentsStore.regionCourtDirectory
  );

  return cache.regionPanelGroups;
}

function getRegionDocumentGroups(state, clientsSelectors) {
  const cache = getClientsDerivedCache(state);
  const clientsListStore = getClientsListStore(state);
  const documentsStore = getDocumentsStore(state);
  const sortedRegionOptions = getSortedRegionOptions(state, clientsSelectors);
  const selectedRegionIdent = clientsListStore.selectedRegionIdent;

  if (
    cache.regionDocumentGroupsSource === sortedRegionOptions
    && cache.regionDocumentGroupsIdent === selectedRegionIdent
    && cache.regionDocumentGroupsDirectoryRef === documentsStore.regionDocumentDirectory
    && cache.regionDocumentGroupsUploadedRef === documentsStore.uploadedRegionDocuments
  ) {
    return cache.regionDocumentGroups;
  }

  cache.regionDocumentGroupsSource = sortedRegionOptions;
  cache.regionDocumentGroupsIdent = selectedRegionIdent;
  cache.regionDocumentGroupsDirectoryRef = documentsStore.regionDocumentDirectory;
  cache.regionDocumentGroupsUploadedRef = documentsStore.uploadedRegionDocuments;
  cache.regionDocumentGroups = clientsSelectors.getRegionDocumentGroups(
    selectedRegionIdent,
    sortedRegionOptions,
    documentsStore.regionDocumentDirectory,
    documentsStore.uploadedRegionDocuments
  );

  return cache.regionDocumentGroups;
}

function createClientsDerivedStateController(dependencies) {
  const {
    clamp,
    clientsSelectors,
    normalizeSearchValue
  } = dependencies;

  return {
    get statusOptions() {
      return getStatusOptions(this, clientsSelectors);
    },

    get regionCounts() {
      return getClientsListStore(this).regionCountsMap;
    },

    get sortedRegionOptions() {
      return getSortedRegionOptions(this, clientsSelectors);
    },

    get filteredRegionOptions() {
      return getFilteredRegionOptions(this, clientsSelectors, normalizeSearchValue);
    },

    get selectedRegionOption() {
      return getSelectedRegionOption(this, clientsSelectors);
    },

    get selectedRegionLabel() {
      return this.selectedRegionOption ? this.selectedRegionOption.name : "Все области";
    },

    get assignedRegionIdent() {
      return this.account?.assignedRegionIdent || "";
    },

    get isRegionLockedByRole() {
      return Boolean(this.assignedRegionIdent && this.account?.role !== "Глава");
    },

    get showRegionSelector() {
      return !this.isRegionLockedByRole;
    },

    get filteredClients() {
      return getFilteredClients(this, clientsSelectors, normalizeSearchValue);
    },

    get selectedClient() {
      return getSelectedClient(this, clientsSelectors);
    },

    get selectedClientProfile() {
      return getSelectedClientProfile(this, clientsSelectors);
    },

    get isClientProfileVisible() {
      return Boolean(this.selectedClientProfile);
    },

    get isClientProfileEditing() {
      const clientProfileStore = getClientProfileStore(this);
      return Boolean(
        clientProfileStore.selectedClientId
        && clientProfileStore.editingClientId === clientProfileStore.selectedClientId
      );
    },

    get selectedClientStatusOption() {
      const clientProfileStore = getClientProfileStore(this);
      const profileDraft = clientProfileStore.clientProfileDraft || {};
      const statusKey = profileDraft.statusKey || this.selectedClientProfile?.statusKey || "newDeal";
      const statusOptions = getStatusOptions(this, clientsSelectors);
      return statusOptions.find((option) => option.value === statusKey) || statusOptions[0];
    },

    get selectedClientDocuments() {
      return getSelectedClientDocuments(this, clientsSelectors);
    },

    get selectedClientDocumentCount() {
      return this.selectedClientDocuments.length;
    },

    get canUploadClientDocuments() {
      const clientProfileStore = getClientProfileStore(this);
      const documentsStore = getDocumentsStore(this);
      return Boolean(clientProfileStore.selectedClientId) && this.selectedClientDocumentCount < documentsStore.maxClientDocuments;
    },

    get isClientDocumentsUploading() {
      const clientProfileStore = getClientProfileStore(this);
      const documentsStore = getDocumentsStore(this);

      if (!clientProfileStore.selectedClientId) {
        return false;
      }

      return (documentsStore.clientDocumentUploadProgress[clientProfileStore.selectedClientId] || 0) > 0;
    },

    get createClientSelectedStatusOption() {
      const createClientStore = getCreateClientStore(this);
      const createClientDraft = createClientStore.createClientDraft || {};
      const statusKey = createClientDraft.statusKey || "newDeal";
      const statusOptions = getStatusOptions(this, clientsSelectors);
      return statusOptions.find((option) => option.value === statusKey) || statusOptions[0];
    },

    get createClientSelectedRegionOption() {
      const createClientStore = getCreateClientStore(this);
      const createClientDraft = createClientStore.createClientDraft || {};
      const regionIdent = createClientDraft.regionIdent || "";
      return getSortedRegionOptions(this, clientsSelectors).find((region) => region.ident === regionIdent) || null;
    },

    get createClientSelectedRegionLabel() {
      return this.createClientSelectedRegionOption?.name || "Выберите область";
    },

    get createClientFilteredRegionOptions() {
      return getCreateClientFilteredRegionOptions(this, clientsSelectors, normalizeSearchValue);
    },

    get canSaveNewClient() {
      const createClientStore = getCreateClientStore(this);
      const createClientDraft = createClientStore.createClientDraft || {};
      return Boolean(String(createClientDraft.fullName || "").trim());
    },

    get totalClientPages() {
      return Math.max(1, Math.ceil(getFilteredClients(this, clientsSelectors, normalizeSearchValue).length / getClientsListStore(this).clientsPerPage));
    },

    get paginatedClients() {
      const cache = getClientsDerivedCache(this);
      const clientsListStore = getClientsListStore(this);
      const currentPage = clamp(clientsListStore.clientsPage, 1, this.totalClientPages);
      const filteredClients = getFilteredClients(this, clientsSelectors, normalizeSearchValue);

      if (
        cache.paginatedClientsSource === filteredClients
        && cache.paginatedClientsPage === currentPage
        && cache.paginatedClientsPerPage === clientsListStore.clientsPerPage
      ) {
        return cache.paginatedClients;
      }

      const startIndex = (currentPage - 1) * clientsListStore.clientsPerPage;
      cache.paginatedClientsSource = filteredClients;
      cache.paginatedClientsPage = currentPage;
      cache.paginatedClientsPerPage = clientsListStore.clientsPerPage;
      cache.paginatedClients = filteredClients.slice(startIndex, startIndex + clientsListStore.clientsPerPage);

      return cache.paginatedClients;
    },

    get clientsSummaryCount() {
      return getFilteredClients(this, clientsSelectors, normalizeSearchValue).length;
    },

    get selectedStatusOption() {
      const clientsListStore = getClientsListStore(this);
      const statusOptions = getStatusOptions(this, clientsSelectors);
      return statusOptions.find((option) => option.value === clientsListStore.statusFilter) || statusOptions[0];
    },

    get regionPanelTitle() {
      return clientsSelectors.getRegionPanelTitle(getClientsListStore(this).selectedRegionIdent, getSelectedRegionOption(this, clientsSelectors));
    },

    get regionPanelGroups() {
      return getRegionPanelGroups(this, clientsSelectors);
    },

    get selectedRegionCourts() {
      return getRegionPanelGroups(this, clientsSelectors)[0]?.courts || [];
    },

    get selectedRegionCourtCount() {
      return this.selectedRegionCourts.length;
    },

    get regionDocumentGroups() {
      return getRegionDocumentGroups(this, clientsSelectors);
    },

    get selectedRegionDocuments() {
      return getRegionDocumentGroups(this, clientsSelectors)[0]?.documents || [];
    },

    get canUploadRegionDocuments() {
      const clientsListStore = getClientsListStore(this);
      const documentsStore = getDocumentsStore(this);
      return clientsListStore.selectedRegionIdent !== "all" && (getRegionDocumentGroups(this, clientsSelectors)[0]?.documents || []).length < documentsStore.maxRegionDocuments;
    },

    get isRegionDocumentsUploading() {
      const clientsListStore = getClientsListStore(this);
      const documentsStore = getDocumentsStore(this);
      if (clientsListStore.selectedRegionIdent === "all") {
        return false;
      }

      return (documentsStore.regionDocumentUploadProgress[clientsListStore.selectedRegionIdent] || 0) > 0;
    },

    get selectedRegionDocumentCount() {
      if (getClientsListStore(this).selectedRegionIdent === "all") {
        return 0;
      }

      return (getRegionDocumentGroups(this, clientsSelectors)[0]?.documents || []).length;
    },

    get canAddCourtRecord() {
      return getClientsListStore(this).selectedRegionIdent !== "all";
    },

    get isRegionInspectorVisible() {
      return getClientsListStore(this).selectedRegionIdent !== "all";
    }
  };
}

const clientsDerivedStateController = {
  createClientsDerivedStateController
};

export { clientsDerivedStateController, createClientsDerivedStateController };


