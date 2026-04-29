import { INSPECTOR_TEXT, confirmRegionInspectorRemoval } from "./clients-inspector-utils.js";
import { syncStateSlicePatch, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import {
  getClientProfileStateOwner,
  getClientProfileStore,
  getClientsListStore,
  getDocumentsStateOwner,
  getDocumentsStore
} from "./clients-store-access.js";
import {
  getWorkspaceClientsScrollTop,
  setWorkspaceClientsScrollTop
} from "../workspace/workspace-scroll-utils.js";

function finishClientProfileReturn(component, clientProfileStore, clientProfileStateOwner, returnScrollY) {
  component.$nextTick?.(() => {
    setWorkspaceClientsScrollTop(returnScrollY);
    window.requestAnimationFrame(() => {
      setWorkspaceClientsScrollTop(returnScrollY);
      syncStateSlicePatch(clientProfileStore, clientProfileStateOwner, {
        clientProfileReturnTab: "clients",
        clientProfileReturnScrollY: 0,
        clientsProfileReturnTransitioning: false
      });
    });
  });
}

function createClientsProfileViewController(dependencies) {
  const { readFileAsDataUrl, buildClientProfileDraft } = dependencies;

  return {
    openClientProfile(clientId, navigationContext = null) {
      const clientsListStore = getClientsListStore(this);
      if (!clientId || !clientsListStore.clients.some((client) => client.id === clientId)) {
        return;
      }

      const clientProfileStore = getClientProfileStore(this);
      const clientProfileStateOwner = getClientProfileStateOwner(this);
      const fallbackScrollY = getWorkspaceClientsScrollTop();
      const nextReturnTab = navigationContext?.tab || this.currentTab || "clients";
      const nextReturnScrollY = Number.isFinite(navigationContext?.scrollY)
        ? navigationContext.scrollY
        : fallbackScrollY;
      syncStateSlicePatch(clientProfileStore, clientProfileStateOwner, {
        clientsProfileReturnTransitioning: false,
        clientProfileReturnTab: nextReturnTab,
        clientProfileReturnScrollY: nextReturnScrollY,
        selectedClientId: clientId
      });
      this.closeRegionMenu?.();
      this.closeStatusMenu?.();
      this.closeClientLawyerMenu?.();
      this.closeClientProfileStatusMenu();
      this.closeClientProfileRegionMenu();
      this.cancelClientProfileEdit();
      this.commitWorkspaceNavigationState?.({
        stateOverrides: {
          tab: "clients",
          selectedClientId: clientId,
          clientProfileReturnTab: nextReturnTab,
          clientProfileReturnScrollY: nextReturnScrollY,
          openLawyerDetailsId: "",
          workspaceScrollY: 0
        }
      });
      this.$nextTick?.(() => {
        window.requestAnimationFrame(() => {
          setWorkspaceClientsScrollTop(0);
        });
      });
    },

    closeClientProfile() {
      const clientProfileStore = getClientProfileStore(this);
      const clientProfileStateOwner = getClientProfileStateOwner(this);
      const documentsStore = getDocumentsStore(this);
      const documentsStateOwner = getDocumentsStateOwner(this);
      const returnScrollY = Number.isFinite(clientProfileStore.clientProfileReturnScrollY)
        ? clientProfileStore.clientProfileReturnScrollY
        : 0;
      const returnTab = clientProfileStore.clientProfileReturnTab || "clients";

      this.closeClientLawyerMenu?.();
      this.closeClientProfileStatusMenu();
      this.closeClientProfileRegionMenu();
      this.cancelClientProfileEdit();

      if (returnTab !== "clients") {
        syncStateSliceValue(clientProfileStore, clientProfileStateOwner, "clientsProfileReturnTransitioning", true);
        if (returnTab === "lawyers") {
          this.restorePreservedLawyersBoardUiState?.();
        }
        syncStateSliceValue(clientProfileStore, clientProfileStateOwner, "selectedClientId", "");
        syncStateSliceValue(documentsStore, documentsStateOwner, "pendingClientDocumentClientId", null);
        this.goToTab?.(returnTab, {
          stateOverrides: {
            selectedClientId: "",
            clientProfileReturnTab: "clients",
            clientProfileReturnScrollY: 0,
            workspaceScrollY: returnScrollY,
            openLawyerDetailsId: this.openLawyerDetailsId || ""
          }
        });
        finishClientProfileReturn(this, clientProfileStore, clientProfileStateOwner, returnScrollY);
        return;
      }

      syncStateSliceValue(clientProfileStore, clientProfileStateOwner, "clientsProfileReturnTransitioning", true);
      syncStateSliceValue(clientProfileStore, clientProfileStateOwner, "selectedClientId", "");
      syncStateSliceValue(documentsStore, documentsStateOwner, "pendingClientDocumentClientId", null);
      this.commitWorkspaceNavigationState?.({
        stateOverrides: {
          tab: "clients",
          selectedClientId: "",
          clientProfileReturnTab: "clients",
          clientProfileReturnScrollY: 0,
          openLawyerDetailsId: "",
          workspaceScrollY: returnScrollY
        }
      });
      finishClientProfileReturn(this, clientProfileStore, clientProfileStateOwner, returnScrollY);
    },

    startClientProfileEdit() {
      if (!this.selectedClientProfile) {
        return;
      }

      syncStateSlicePatch(getClientProfileStore(this), getClientProfileStateOwner(this), {
        editingClientId: getClientProfileStore(this).selectedClientId,
        clientProfileDraft: buildClientProfileDraft(this.selectedClientProfile),
        selectedClientAvatarDraft: this.selectedClientProfile.avatarUrl || ""
      });
    },

    cancelClientProfileEdit() {
      syncStateSlicePatch(getClientProfileStore(this), getClientProfileStateOwner(this), {
        editingClientId: "",
        clientProfileDraft: {},
        selectedClientAvatarDraft: ""
      });
      this.closeClientProfileStatusMenu();
      this.closeClientProfileRegionMenu();

      if (this.$refs.clientProfileAvatarInput) {
        this.$refs.clientProfileAvatarInput.value = "";
      }
    },

    toggleClientProfileStatusMenu() {
      const clientProfileStore = getClientProfileStore(this);
      this.closeClientProfileRegionMenu();
      syncStateSliceValue(
        clientProfileStore,
        getClientProfileStateOwner(this),
        "isClientProfileStatusMenuOpen",
        !clientProfileStore.isClientProfileStatusMenuOpen
      );
    },

    closeClientProfileStatusMenu() {
      syncStateSliceValue(getClientProfileStore(this), getClientProfileStateOwner(this), "isClientProfileStatusMenuOpen", false);
    },

    toggleClientProfileRegionMenu() {
      const clientProfileStore = getClientProfileStore(this);
      this.closeClientProfileStatusMenu();
      syncStateSliceValue(
        clientProfileStore,
        getClientProfileStateOwner(this),
        "isClientProfileRegionMenuOpen",
        !clientProfileStore.isClientProfileRegionMenuOpen
      );
    },

    closeClientProfileRegionMenu() {
      syncStateSliceValue(getClientProfileStore(this), getClientProfileStateOwner(this), "isClientProfileRegionMenuOpen", false);
    },

    selectClientProfileRegion(regionIdent) {
      const regionOption = this.sortedRegionOptions.find((region) => region.ident === regionIdent);

      if (!regionOption) {
        return;
      }

      const clientProfileStore = getClientProfileStore(this);
      syncStateSliceValue(clientProfileStore, getClientProfileStateOwner(this), "clientProfileDraft", {
        ...clientProfileStore.clientProfileDraft,
        regionIdent: regionOption.ident,
        regionName: regionOption.name
      });
      this.closeClientProfileRegionMenu();
    },

    selectClientProfileStatus(statusValue) {
      const clientProfileStore = getClientProfileStore(this);
      syncStateSliceValue(clientProfileStore, getClientProfileStateOwner(this), "clientProfileDraft", {
        ...clientProfileStore.clientProfileDraft,
        statusKey: statusValue
      });
      this.closeClientProfileStatusMenu();
    },

    async uploadSelectedClientAvatar(event) {
      const file = (event?.target?.files || [])[0];
      const clientProfileStore = getClientProfileStore(this);

      if (!file || !clientProfileStore.selectedClientId) {
        return;
      }

      try {
        const avatarUrl = await readFileAsDataUrl(file);
        syncStateSliceValue(
          getClientProfileStore(this),
          getClientProfileStateOwner(this),
          "selectedClientAvatarDraft",
          avatarUrl
        );
      } finally {
        if (event?.target) {
          event.target.value = "";
        }
      }
    },

    async saveClientProfile() {
      const clientProfileStore = getClientProfileStore(this);
      const clientId = clientProfileStore.selectedClientId;
      const draft = clientProfileStore.clientProfileDraft;

      if (!clientId || clientProfileStore.editingClientId !== clientId || !draft) {
        return;
      }

      const nextFullName = String(draft.fullName || "").trim();
      const nextPhone = String(draft.phone || "").trim();
      const nextEmail = String(draft.email || "").trim();
      const nextCity = String(draft.city || "").trim();
      const nextRegionIdent = String(draft.regionIdent || this.selectedClientProfile?.regionIdent || "").trim();
      const nextRegionOption = this.sortedRegionOptions.find((region) => region.ident === nextRegionIdent);
      await this.commitWorkspaceMutation?.("updateClientProfile", {
        clientId,
        draft: {
          ...draft,
          fullName: nextFullName,
          phone: nextPhone,
          email: nextEmail,
          city: nextCity,
          regionIdent: nextRegionOption?.ident || this.selectedClientProfile?.regionIdent || "",
          regionName: nextRegionOption?.name || this.selectedClientProfile?.regionName || ""
        },
        avatarUrl: clientProfileStore.selectedClientAvatarDraft || this.selectedClientProfile?.avatarUrl || ""
      });

      this.refreshClientsDerivedState?.();
      this.cancelClientProfileEdit();
    },

    async deleteSelectedClient() {
      const selectedClient = this.selectedClient;

      if (!selectedClient) {
        return;
      }

      const clientLabel = selectedClient.fullName || INSPECTOR_TEXT.fallbackClientLabel || "клиент";
      if (!confirmRegionInspectorRemoval("клиента", clientLabel, INSPECTOR_TEXT.fallbackClientLabel || "клиент")) {
        return;
      }

      const clientId = selectedClient.id;
      const documentsStore = getDocumentsStore(this);
      const nextClientDocumentUploadProgress = { ...documentsStore.clientDocumentUploadProgress };
      const nextClientDocumentUploadTimers = { ...documentsStore.clientDocumentUploadTimers };

      if (nextClientDocumentUploadTimers[clientId]) {
        window.clearInterval(nextClientDocumentUploadTimers[clientId]);
      }

      delete nextClientDocumentUploadProgress[clientId];
      delete nextClientDocumentUploadTimers[clientId];
      await this.commitWorkspaceMutation?.("deleteClient", {
        clientId
      });
      syncStateSliceValue(
        getDocumentsStore(this),
        getDocumentsStateOwner(this),
        "clientDocumentUploadProgress",
        nextClientDocumentUploadProgress
      );
      syncStateSliceValue(
        getDocumentsStore(this),
        getDocumentsStateOwner(this),
        "clientDocumentUploadTimers",
        nextClientDocumentUploadTimers
      );

      this.refreshClientsDerivedState?.();
      this.resetClientsPagination?.();
      this.closeClientProfile();
    }
  };
}

const clientsProfileViewController = {
  createClientsProfileViewController
};

export { clientsProfileViewController, createClientsProfileViewController };


