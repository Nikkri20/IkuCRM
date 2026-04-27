import {
  INSPECTOR_TEXT,
  confirmRegionInspectorRemoval
} from "./clients-inspector-utils.js";
import { syncStateSlicePatch, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { getClientsListStore, getDocumentsStateOwner, getDocumentsStore } from "./clients-store-access.js";

function createClientsCourtsController() {
  return {
    get editingCourtDraft() {
      const documentsStore = getDocumentsStore(this);
      return documentsStore.editingCourtId ? documentsStore.courtDrafts[documentsStore.editingCourtId] || null : null;
    },

    get isCourtEditorOpen() {
      return Boolean(this.editingCourtDraft);
    },

    get editingCourt() {
      const clientsListStore = getClientsListStore(this);
      const documentsStore = getDocumentsStore(this);
      return this.findCourtById(clientsListStore.selectedRegionIdent, documentsStore.editingCourtId);
    },

    get isEditingPendingCourt() {
      return this.isPendingCourt(getDocumentsStore(this).editingCourtId);
    },

    get editingCourtTitle() {
      const draft = this.editingCourtDraft;
      const fallbackLabel = this.isEditingPendingCourt ? INSPECTOR_TEXT.newCourtLabel : INSPECTOR_TEXT.fallbackCourtLabel;
      return this.getCourtDisplayText(String(draft?.name || "").trim() || fallbackLabel);
    },

    async discardPendingNewCourts() {
      await this.commitWorkspaceMutation?.("discardPendingNewCourts");
    },

    clearCourtDraftState(courtId) {
      const documentsStore = getDocumentsStore(this);
      const documentsStateOwner = getDocumentsStateOwner(this);
      if (documentsStore.editingCourtId === courtId) {
        syncStateSliceValue(documentsStore, documentsStateOwner, "editingCourtId", "");
      }

      if (!documentsStore.courtDrafts[courtId]) {
        return;
      }

      const nextDrafts = { ...documentsStore.courtDrafts };
      delete nextDrafts[courtId];
      syncStateSliceValue(documentsStore, documentsStateOwner, "courtDrafts", nextDrafts);
    },

    toggleCourt(courtId) {
      const documentsStore = getDocumentsStore(this);
      const documentsStateOwner = getDocumentsStateOwner(this);
      const expandedCourtIds = Array.isArray(documentsStore.expandedCourtIds) ? documentsStore.expandedCourtIds : [];
      if (expandedCourtIds.includes(courtId)) {
        syncStateSliceValue(
          documentsStore,
          documentsStateOwner,
          "expandedCourtIds",
          expandedCourtIds.filter((id) => id !== courtId)
        );
        return;
      }

      syncStateSliceValue(
        documentsStore,
        documentsStateOwner,
        "expandedCourtIds",
        [...expandedCourtIds, courtId]
      );
    },

    isCourtExpanded(courtId) {
      const expandedCourtIds = getDocumentsStore(this).expandedCourtIds;
      return Array.isArray(expandedCourtIds) ? expandedCourtIds.includes(courtId) : false;
    },

    isCourtEditing(courtId) {
      return getDocumentsStore(this).editingCourtId === courtId;
    },

    isPendingCourt(courtId) {
      return Object.values(getDocumentsStore(this).regionCourtDirectory || {}).some((entry) =>
        Array.isArray(entry?.courts) && entry.courts.some((court) => court.id === courtId && court.isPendingCreate)
      );
    },

    findCourtById(regionIdent, courtId) {
      const directoryEntry = getDocumentsStore(this).regionCourtDirectory[regionIdent];
      if (!directoryEntry || !Array.isArray(directoryEntry.courts)) {
        return null;
      }

      return directoryEntry.courts.find((court) => court.id === courtId) || null;
    },

    getCourtNoteText(court) {
      return String(court?.note || "")
        .replace(/^Внутренняя\s+пометка\s*:?\s*/i, "")
        .trim();
    },

    getCourtDisplayText(value) {
      const text = String(value || "");
      for (let index = 0; index < text.length; index += 1) {
        const symbol = text[index];
        if (symbol.toLowerCase() !== symbol.toUpperCase()) {
          return `${text.slice(0, index)}${symbol.toUpperCase()}${text.slice(index + 1)}`;
        }
      }

      return text;
    },

    hasCourtDraftChanges(regionIdent, courtId) {
      const draft = getDocumentsStore(this).courtDrafts[courtId];
      const sourceCourt = this.findCourtById(regionIdent, courtId);

      if (!draft || !sourceCourt) {
        return false;
      }

      return (
        this.getCourtDisplayText(String(draft.name || "").trim()) !== this.getCourtDisplayText(String(sourceCourt.name || "").trim())
        || this.getCourtDisplayText(String(draft.address || "").trim()) !== this.getCourtDisplayText(String(sourceCourt.address || "").trim())
        || this.getCourtDisplayText(this.getCourtNoteText({ note: draft.note })) !== this.getCourtDisplayText(this.getCourtNoteText(sourceCourt))
      );
    },

    async requestCloseCourtEditor(options = {}) {
      const { skipConfirm = false } = options;
      const documentsStore = getDocumentsStore(this);
      const courtId = documentsStore.editingCourtId;
      const regionIdent = getClientsListStore(this).selectedRegionIdent;

      if (!courtId) {
        return true;
      }

      if (!skipConfirm && this.hasCourtDraftChanges(regionIdent, courtId)) {
        const confirmed = window.confirm("Отменить изменения в карточке суда?");
        if (!confirmed) {
          return false;
        }
      }

      await this.cancelCourtEdit(courtId);
      return true;
    },

    async startCourtEdit(regionIdent, court) {
      const documentsStore = getDocumentsStore(this);
      const documentsStateOwner = getDocumentsStateOwner(this);
      if (!court?.id || !regionIdent) {
        return;
      }

      if (documentsStore.editingCourtId && documentsStore.editingCourtId !== court.id) {
        const didCloseEditor = await this.requestCloseCourtEditor();
        if (!didCloseEditor) {
          return;
        }
      }

      const expandedCourtIds = Array.isArray(documentsStore.expandedCourtIds) ? documentsStore.expandedCourtIds : [];
      if (!expandedCourtIds.includes(court.id)) {
        syncStateSliceValue(
          documentsStore,
          documentsStateOwner,
          "expandedCourtIds",
          [...expandedCourtIds, court.id]
        );
      }

      syncStateSlicePatch(documentsStore, documentsStateOwner, {
        editingCourtId: court.id,
        courtDrafts: {
        [court.id]: {
          id: court.id,
          regionIdent,
          name: this.getCourtDisplayText(court.name || ""),
          address: this.getCourtDisplayText(court.address || ""),
          note: this.getCourtDisplayText(this.getCourtNoteText(court)),
          sourceUrl: court.sourceUrl || ""
        }
      }
      });

      this.scheduleRegionInspectorTitleCleanup();
    },

    async cancelCourtEdit(courtId) {
      let removedPendingCourt = false;

      if (this.isPendingCourt(courtId)) {
        const mutation = await this.commitWorkspaceMutation?.("removePendingCourt", {
          courtId
        });
        removedPendingCourt = Boolean(mutation?.removedPendingCourt);
      }

      if (removedPendingCourt) {
        const documentsStore = getDocumentsStore(this);
        syncStateSliceValue(
          documentsStore,
          getDocumentsStateOwner(this),
          "expandedCourtIds",
          documentsStore.expandedCourtIds.filter((id) => id !== courtId)
        );
      }

      this.clearCourtDraftState(courtId);
    },

    async saveCourtEdit(regionIdent, courtId) {
      const documentsStore = getDocumentsStore(this);
      const draft = documentsStore.courtDrafts[courtId];
      const directoryEntry = documentsStore.regionCourtDirectory[regionIdent];

      if (!draft || !directoryEntry || !Array.isArray(directoryEntry.courts)) {
        return;
      }

      await this.commitWorkspaceMutation?.("saveRegionCourt", {
        regionIdent,
        courtId,
        name: this.getCourtDisplayText(String(draft.name || "").trim()),
        address: this.getCourtDisplayText(String(draft.address || "").trim()),
        note: this.getCourtDisplayText(this.getCourtNoteText({ note: draft.note }))
      });

      this.clearCourtDraftState(courtId);
    },

    async deleteRegionCourt(regionIdent, courtId) {
      const documentsStore = getDocumentsStore(this);
      const directoryEntry = documentsStore.regionCourtDirectory[regionIdent];

      if (!directoryEntry || !Array.isArray(directoryEntry.courts)) {
        return;
      }

      const courtName = directoryEntry.courts.find((court) => court.id === courtId)?.name || INSPECTOR_TEXT.fallbackCourtLabel;
      if (!confirmRegionInspectorRemoval("суд", courtName, INSPECTOR_TEXT.fallbackCourtLabel)) {
        return;
      }

      await this.commitWorkspaceMutation?.("deleteRegionCourt", {
        regionIdent,
        courtId
      });

      syncStateSliceValue(
        documentsStore,
        getDocumentsStateOwner(this),
        "expandedCourtIds",
        (Array.isArray(documentsStore.expandedCourtIds) ? documentsStore.expandedCourtIds : []).filter((id) => id !== courtId)
      );
      this.clearCourtDraftState(courtId);
    },

    async addRegionCourt(regionIdent) {
      const documentsStore = getDocumentsStore(this);
      if (!regionIdent || regionIdent === "all") {
        return;
      }

      if (documentsStore.editingCourtId) {
        const didCloseEditor = await this.requestCloseCourtEditor();
        if (!didCloseEditor) {
          return;
        }
      }

      const regionName = this.selectedRegionOption?.name || documentsStore.regionCourtDirectory[regionIdent]?.regionName || INSPECTOR_TEXT.newRegionLabel;
      const mutation = await this.commitWorkspaceMutation?.("addRegionCourt", {
        regionIdent,
        regionName,
        newCourtLabel: INSPECTOR_TEXT.newCourtLabel,
        newRegionLabel: INSPECTOR_TEXT.newRegionLabel
      });
      const nextCourtId = mutation?.createdCourtId || "";

      if (!nextCourtId) {
        return;
      }

      syncStateSliceValue(
        documentsStore,
        getDocumentsStateOwner(this),
        "expandedCourtIds",
        [...(Array.isArray(documentsStore.expandedCourtIds) ? documentsStore.expandedCourtIds : []), nextCourtId]
      );
      await this.startCourtEdit(regionIdent, {
        id: nextCourtId,
        name: INSPECTOR_TEXT.newCourtLabel,
        address: "",
        note: "",
        sourceUrl: "",
        isPendingCreate: true
      });
      this.scheduleRegionInspectorTitleCleanup();
    }
  };
}

const clientsCourtsController = {
  createClientsCourtsController
};

export { clientsCourtsController, createClientsCourtsController };


