import { INSPECTOR_TEXT, confirmRegionInspectorRemoval } from "./clients-inspector-utils.js";
import { syncStateSlicePatch, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { getCreateClientStateOwner, getCreateClientStore, getDocumentsStore } from "./clients-store-access.js";

function createClientsCreateClientController(dependencies) {
  const { readFileAsDataUrl, buildNewClientDraft, mapCreateClientDocuments } = dependencies;

  return {
    syncCreateClientDraftField(field, value) {
      const createClientStore = getCreateClientStore(this);
      const createClientStateOwner = getCreateClientStateOwner(this);
      const draft = createClientStore.createClientDraft || {};

      syncStateSliceValue(createClientStore, createClientStateOwner, "createClientDraft", {
        ...draft,
        [field]: value
      });
    },

    openCreateClientModal() {
      const createClientStore = getCreateClientStore(this);
      const createClientStateOwner = getCreateClientStateOwner(this);
      this.closeRegionMenu?.();
      this.closeStatusMenu?.();
      syncStateSlicePatch(createClientStore, createClientStateOwner, {
        isCreateClientOpen: true,
        isCreateClientRegionMenuOpen: false,
        isCreateClientStatusMenuOpen: false,
        isCreateClientLawyerMenuOpen: false,
        createClientRegionQuery: "",
        createClientDraft: buildNewClientDraft(this),
        createClientAvatarDraft: "",
        createClientDocuments: []
      });
    },

    closeCreateClientModal() {
      syncStateSlicePatch(getCreateClientStore(this), getCreateClientStateOwner(this), {
        isCreateClientOpen: false,
        isCreateClientRegionMenuOpen: false,
        isCreateClientStatusMenuOpen: false,
        isCreateClientLawyerMenuOpen: false,
        createClientRegionQuery: "",
        createClientDraft: {},
        createClientAvatarDraft: "",
        createClientDocuments: []
      });

      if (this.$refs.createClientAvatarInput) {
        this.$refs.createClientAvatarInput.value = "";
      }

      if (this.$refs.createClientDocumentsInput) {
        this.$refs.createClientDocumentsInput.value = "";
      }
    },

    toggleCreateClientRegionMenu() {
      const createClientStore = getCreateClientStore(this);
      const createClientStateOwner = getCreateClientStateOwner(this);
      if (!createClientStore.isCreateClientOpen) {
        return;
      }

      const nextIsOpen = !createClientStore.isCreateClientRegionMenuOpen;
      syncStateSliceValue(createClientStore, createClientStateOwner, "isCreateClientRegionMenuOpen", nextIsOpen);
      if (nextIsOpen) {
        syncStateSliceValue(createClientStore, createClientStateOwner, "createClientRegionQuery", "");
        this.$nextTick?.(() => this.$refs.createClientRegionSearchInput?.focus());
      }
    },

    closeCreateClientRegionMenu() {
      syncStateSliceValue(getCreateClientStore(this), getCreateClientStateOwner(this), "isCreateClientRegionMenuOpen", false);
    },

    selectCreateClientRegion(regionIdent) {
      const createClientStore = getCreateClientStore(this);
      const createClientStateOwner = getCreateClientStateOwner(this);
      const regionOption = this.sortedRegionOptions.find((region) => region.ident === regionIdent);
      const draft = createClientStore.createClientDraft || {};

      syncStateSliceValue(createClientStore, createClientStateOwner, "createClientDraft", {
        ...draft,
        regionIdent: regionOption?.ident || "",
        regionName: regionOption?.name || ""
      });

      this.closeCreateClientRegionMenu();
    },

    toggleCreateClientStatusMenu() {
      const createClientStore = getCreateClientStore(this);
      if (!createClientStore.isCreateClientOpen) {
        return;
      }

      syncStateSliceValue(
        createClientStore,
        getCreateClientStateOwner(this),
        "isCreateClientStatusMenuOpen",
        !createClientStore.isCreateClientStatusMenuOpen
      );
    },

    closeCreateClientStatusMenu() {
      syncStateSliceValue(getCreateClientStore(this), getCreateClientStateOwner(this), "isCreateClientStatusMenuOpen", false);
    },

    selectCreateClientStatus(statusValue) {
      const createClientStore = getCreateClientStore(this);
      const draft = createClientStore.createClientDraft || {};
      syncStateSliceValue(createClientStore, getCreateClientStateOwner(this), "createClientDraft", {
        ...draft,
        statusKey: statusValue
      });
      this.closeCreateClientStatusMenu();
    },

    toggleCreateClientLawyerMenu() {
      const createClientStore = getCreateClientStore(this);
      if (!createClientStore.isCreateClientOpen || !this.clientLawyerOptions?.length) {
        return;
      }

      syncStateSliceValue(
        createClientStore,
        getCreateClientStateOwner(this),
        "isCreateClientLawyerMenuOpen",
        !createClientStore.isCreateClientLawyerMenuOpen
      );
    },

    closeCreateClientLawyerMenu() {
      syncStateSliceValue(getCreateClientStore(this), getCreateClientStateOwner(this), "isCreateClientLawyerMenuOpen", false);
    },

    selectCreateClientLawyer(lawyerId) {
      const createClientStore = getCreateClientStore(this);
      const draft = createClientStore.createClientDraft || {};
      syncStateSliceValue(createClientStore, getCreateClientStateOwner(this), "createClientDraft", {
        ...draft,
        lawyerId: lawyerId || ""
      });
      this.closeCreateClientLawyerMenu();
    },

    clearCreateClientLawyer() {
      const createClientStore = getCreateClientStore(this);
      const draft = createClientStore.createClientDraft || {};
      syncStateSliceValue(createClientStore, getCreateClientStateOwner(this), "createClientDraft", {
        ...draft,
        lawyerId: ""
      });
      this.closeCreateClientLawyerMenu();
    },

    async uploadCreateClientAvatar(event) {
      const file = (event?.target?.files || [])[0];

      if (!file) {
        return;
      }

      try {
        syncStateSliceValue(
          getCreateClientStore(this),
          getCreateClientStateOwner(this),
          "createClientAvatarDraft",
          await readFileAsDataUrl(file)
        );
      } finally {
        if (event?.target) {
          event.target.value = "";
        }
      }
    },

    clearCreateClientAvatar() {
      syncStateSliceValue(getCreateClientStore(this), getCreateClientStateOwner(this), "createClientAvatarDraft", "");
      if (this.$refs.createClientAvatarInput) {
        this.$refs.createClientAvatarInput.value = "";
      }
    },

    openCreateClientDocumentsPicker() {
      this.$refs.createClientDocumentsInput?.click();
    },

    handleCreateClientDocumentsSelected(event) {
      const createClientStore = getCreateClientStore(this);
      const files = Array.from(event?.target?.files || []);

      if (!files.length) {
        return;
      }

      const existingCount = createClientStore.createClientDocuments.length;
      const availableSlots = Math.max(0, getDocumentsStore(this).maxClientDocuments - existingCount);
      const acceptedFiles = files.slice(0, availableSlots);

      if (!acceptedFiles.length) {
        if (event?.target) {
          event.target.value = "";
        }
        return;
      }

      syncStateSliceValue(createClientStore, getCreateClientStateOwner(this), "createClientDocuments", [
        ...createClientStore.createClientDocuments,
        ...mapCreateClientDocuments(acceptedFiles, INSPECTOR_TEXT.localFileCategory)
      ]);

      if (event?.target) {
        event.target.value = "";
      }
    },

    removeCreateClientDocument(documentId) {
      const createClientStore = getCreateClientStore(this);
      const documentItem = createClientStore.createClientDocuments.find((item) => item.id === documentId);

      if (!documentItem) {
        return;
      }

      const documentName = documentItem.name || INSPECTOR_TEXT.fallbackFileLabel;
      if (!confirmRegionInspectorRemoval("файл", documentName, INSPECTOR_TEXT.fallbackFileLabel)) {
        return;
      }

      syncStateSliceValue(
        createClientStore,
        getCreateClientStateOwner(this),
        "createClientDocuments",
        createClientStore.createClientDocuments.filter((item) => item.id !== documentId)
      );
    },

    async saveNewClient() {
      if (!this.canSaveNewClient) {
        return;
      }

      const createClientStateOwner = getCreateClientStateOwner(this);
      const mutation = await this.commitWorkspaceMutation?.("createClient", {
        draft: createClientStateOwner.createClientDraft,
        avatarUrl: createClientStateOwner.createClientAvatarDraft,
        documents: createClientStateOwner.createClientDocuments
      });

      const nextClientId = mutation?.createdClientId || "";

      this.refreshClientsDerivedState?.();
      this.resetClientsPagination?.();
      this.closeCreateClientModal();
      this.openClientProfile(nextClientId);
    }
  };
}

const clientsCreateClientController = {
  createClientsCreateClientController
};

export { clientsCreateClientController, createClientsCreateClientController };
