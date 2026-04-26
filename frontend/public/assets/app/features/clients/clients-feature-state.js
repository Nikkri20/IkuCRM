import { defineStateSliceAliases } from "../../runtime/state-slice-utils.js";
import { createClientsDomainStores } from "./clients-domain-stores.js";

const CLIENTS_LIST_ROOT_BRIDGE_KEYS = [];

function createClientsFeatureState(dependencies) {
  const {
    APP_CONFIG,
    maxDocumentsPerClient,
    buildClientProfileFields,
    getClientsTableHeadStyle
  } = dependencies;

  const {
    clientsListStore,
    clientProfileStore,
    documentsStore,
    tasksStore,
    createClientStore
  } = createClientsDomainStores({
    APP_CONFIG,
    maxDocumentsPerClient
  });

  const clientsListRootBridge = {};

  const state = {
    clientsListStore,
    clientProfileStore,
    documentsStore,
    tasksStore,
    createClientStore,
    ...clientsListRootBridge,
    getClientsTableHeadStyle(tone = "all") {
      return getClientsTableHeadStyle(tone);
    },

    get clientProfileFields() {
      return buildClientProfileFields(this.selectedClientProfile);
    }
  };

  defineStateSliceAliases(clientsListStore, state, CLIENTS_LIST_ROOT_BRIDGE_KEYS);

  defineStateSliceAliases(clientProfileStore, state, [
    "selectedClientId",
    "clientsProfileReturnTransitioning",
    "clientProfileReturnTab",
    "clientProfileReturnScrollY",
    "editingClientId",
    "clientProfileDraft",
    "selectedClientAvatarDraft",
    "isClientProfileStatusMenuOpen",
    "isClientProfileRegionMenuOpen",
    "clientProfileDirectory"
  ]);

  defineStateSliceAliases(documentsStore, state, [
    "regionCourtDirectory",
    "regionDocumentDirectory",
    "clientDocumentDirectory",
    "expandedCourtIds",
    "editingCourtId",
    "courtDrafts",
    "uploadedRegionDocuments",
    "uploadedClientDocuments",
    "pendingDocumentRegionIdent",
    "pendingClientDocumentClientId",
    "maxRegionDocuments",
    "maxClientDocuments",
    "regionDocumentUploadProgress",
    "regionDocumentUploadTimers",
    "clientDocumentUploadProgress",
    "clientDocumentUploadTimers"
  ]);

  defineStateSliceAliases(tasksStore, state, [
    "tasks",
    "activityLog",
    "isClientTaskModalOpen",
    "editingClientTaskId",
    "clientTaskDraft",
    "organizerMonthKey",
    "organizerSelectedDate",
    "isOrganizerDayModalOpen"
  ]);

  defineStateSliceAliases(createClientStore, state, [
    "isCreateClientOpen",
    "isCreateClientRegionMenuOpen",
    "isCreateClientStatusMenuOpen",
    "isCreateClientLawyerMenuOpen",
    "createClientRegionQuery",
    "createClientDraft",
    "createClientAvatarDraft",
    "createClientDocuments"
  ]);

  return state;
}

export { createClientsFeatureState };
