import {
  scheduleRegionInspectorTitleCleanup,
  stripRegionInspectorTitles
} from "./clients-inspector-utils.js";
import { syncStateSlicePatch } from "../../runtime/state-slice-utils.js";
import { getClientsListStateOwner, getClientsListStore, getDocumentsStateOwner, getDocumentsStore } from "./clients-store-access.js";

const REGION_CONTEXT_ANIMATION_MS = 540;

function createClientsRegionSelectionController() {
  return {
    onMapCanvasClick(event) {
      const clientsListStore = getClientsListStore(this);
      if (
        event.target.closest(".clients-region-select")
        || event.target.closest(".clients-map-card__controls")
        || event.target.closest(".ui-dropdown")
        || event.target.closest("[data-region-ident]")
      ) {
        return;
      }

      if (this.isRegionLockedByRole) {
        return;
      }

      if (clientsListStore.selectedRegionIdent !== "all") {
        this.selectRegion("all");
      }
    },

    async selectRegion(regionIdent) {
      const lockedRegionIdent = this.assignedRegionIdent;
      const nextRegionIdent = this.isRegionLockedByRole
        ? lockedRegionIdent
        : (regionIdent || "all");

      if (!nextRegionIdent || (this.isRegionLockedByRole && nextRegionIdent !== lockedRegionIdent)) {
        return;
      }

      if (typeof this.requestCloseCourtEditor === "function") {
        const didCloseEditor = await this.requestCloseCourtEditor();
        if (!didCloseEditor) {
          return;
        }
      }

      const clientsListStore = getClientsListStore(this);
      const clientsListStateOwner = getClientsListStateOwner(this);
      const wasRegionContextVisible = clientsListStore.selectedRegionIdent !== "all";
      const willRegionContextVisible = nextRegionIdent !== "all";
      const shouldAnimateRegionContext = wasRegionContextVisible !== willRegionContextVisible;
      window.clearTimeout(clientsListStore.regionContextAnimationTimer);

      syncStateSlicePatch(getClientsListStore(this), getClientsListStateOwner(this), {
        selectedRegionIdent: nextRegionIdent,
        hoveredRegionIdent: null,
        regionContextAnimating: shouldAnimateRegionContext,
        regionContextAnimationDirection: shouldAnimateRegionContext
          ? (willRegionContextVisible ? "enter" : "leave")
          : ""
      });

      if (shouldAnimateRegionContext) {
        clientsListStore.regionContextAnimationTimer = window.setTimeout(() => {
          syncStateSlicePatch(clientsListStore, clientsListStateOwner, {
            regionContextAnimating: false,
            regionContextAnimationDirection: "",
            regionContextAnimationTimer: null
          });
          if (typeof this.renderRegionMap === "function") {
            this.renderRegionMap();
          }
        }, REGION_CONTEXT_ANIMATION_MS);
      } else {
        clientsListStore.regionContextAnimationTimer = null;
      }

      if (typeof this.discardPendingNewCourts === "function") {
        await this.discardPendingNewCourts();
      }
      syncStateSlicePatch(getDocumentsStore(this), getDocumentsStateOwner(this), {
        expandedCourtIds: [],
        editingCourtId: "",
        courtDrafts: {},
        pendingDocumentRegionIdent: null
      });
      this.resetClientsPagination();
      this.closeRegionMenu();
      this.syncRegionMapSelection();
      this.scheduleRegionInspectorTitleCleanup();
    },

    stripRegionInspectorTitles() {
      stripRegionInspectorTitles(this.$root || document);
    },

    scheduleRegionInspectorTitleCleanup() {
      scheduleRegionInspectorTitleCleanup(this);
    }
  };
}

const clientsRegionSelectionController = {
  createClientsRegionSelectionController
};

export { clientsRegionSelectionController, createClientsRegionSelectionController };
