import { getClientProfileStore } from "../clients/clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { getWorkspaceClientsScrollTop, setWorkspaceClientsScrollTop } from "../workspace/workspace-scroll-utils.js";
import { getLawyersBoardStore } from "./lawyers-store-access.js";

function createLawyersClientAssignmentController() {
  return {
    _positionLawyerMenuFixed() {
      window.requestAnimationFrame(() => {
        const aside = document.querySelector(".client-profile-field--lawyer");
        const menu = document.querySelector('[data-testid="client-profile-lawyer-menu"]');
        if (!aside || !menu) return;
        const rect = aside.getBoundingClientRect();
        menu.style.position = "fixed";
        menu.style.left = rect.left + "px";
        menu.style.width = rect.width + "px";
        menu.style.right = "auto";
        menu.style.bottom = (window.innerHeight - rect.top + 12) + "px";
        menu.style.top = "auto";
      });
    },
    _resetLawyerMenuPosition() {
      const menu = document.querySelector('[data-testid="client-profile-lawyer-menu"]');
      if (!menu) return;
      menu.style.position = "";
      menu.style.left = "";
      menu.style.width = "";
      menu.style.right = "";
      menu.style.bottom = "";
      menu.style.top = "";
    },
    openClientLawyerMenu() {
      const clientProfileStore = getClientProfileStore(this);
      if (!clientProfileStore.selectedClientId) {
        return;
      }
      syncStateSliceValue(getLawyersBoardStore(this), this, "isClientLawyerMenuOpen", true);
      this._positionLawyerMenuFixed();
    },
    toggleClientLawyerMenu() {
      const clientProfileStore = getClientProfileStore(this);
      const lawyersBoardStore = getLawyersBoardStore(this);
      if (!clientProfileStore.selectedClientId) {
        return;
      }
      const opening = !lawyersBoardStore.isClientLawyerMenuOpen;
      syncStateSliceValue(lawyersBoardStore, this, "isClientLawyerMenuOpen", opening);
      if (opening) this._positionLawyerMenuFixed();
      else this._resetLawyerMenuPosition();
    },
    closeClientLawyerMenu() {
      syncStateSliceValue(getLawyersBoardStore(this), this, "isClientLawyerMenuOpen", false);
      this._resetLawyerMenuPosition();
    },
    async assignLawyerToSelectedClient(lawyerId) {
      const clientProfileStore = getClientProfileStore(this);
      if (!clientProfileStore.selectedClientId || !lawyerId) {
        return;
      }
      await this.commitWorkspaceMutation?.("updateClientLawyer", { clientId: clientProfileStore.selectedClientId, lawyerId });
      this.closeClientLawyerMenu();
    },
    async unassignLawyerFromSelectedClient() {
      const clientProfileStore = getClientProfileStore(this);
      if (!clientProfileStore.selectedClientId) {
        return;
      }
      await this.commitWorkspaceMutation?.("updateClientLawyer", { clientId: clientProfileStore.selectedClientId, lawyerId: "" });
      this.closeClientLawyerMenu();
    },
    focusLawyerCard(lawyerId) {
      if (!lawyerId) {
        return;
      }
      const lawyersBoardStore = getLawyersBoardStore(this);

      const filtered = this.filteredLawyersWithStats || [];
      const perPage = lawyersBoardStore.lawyersPerPage || 6;
      const lawyerIndex = filtered.findIndex((l) => l.id === lawyerId);
      if (lawyerIndex >= 0) {
        const targetPage = Math.floor(lawyerIndex / perPage) + 1;
        syncStateSliceValue(lawyersBoardStore, this, "lawyersPage", targetPage);
      }

      syncStateSliceValue(lawyersBoardStore, this, "highlightedLawyerId", lawyerId);
      if (lawyersBoardStore.lawyerHighlightTimer) {
        window.clearTimeout(lawyersBoardStore.lawyerHighlightTimer);
      }
      const targetCard = document.getElementById(`lawyer-card-${lawyerId}`);
      targetCard?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      syncStateSliceValue(lawyersBoardStore, this, "lawyerHighlightTimer", window.setTimeout(() => {
        if (lawyersBoardStore.highlightedLawyerId === lawyerId) {
          syncStateSliceValue(lawyersBoardStore, this, "highlightedLawyerId", "");
        }
        syncStateSliceValue(lawyersBoardStore, this, "lawyerHighlightTimer", null);
      }, 1800));
    },
    openLawyerFromClientProfile(lawyerId) {
      if (!lawyerId) {
        return;
      }
      const returnClientId = this.selectedClientId || "";
      const lawyersBoardStore = getLawyersBoardStore(this);
      this.selectedClientId = "";
      this.pendingClientDocumentClientId = null;
      this.closeClientLawyerMenu();
      this.closeClientProfileStatusMenu?.();
      this.cancelClientProfileEdit?.();
      syncStateSliceValue(lawyersBoardStore, this, "openLawyerDetailsId", lawyerId);
      if (returnClientId) {
        syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileReturnClientId", returnClientId);
        syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileReturnLawyerId", "");
      }
      this.goToTab?.("lawyers", {
        stateOverrides: {
          selectedClientId: "",
          openLawyerDetailsId: lawyerId
        }
      });
    },
    openLawyerProfileFromLawyer(lawyerId) {
      const currentLawyerId = getLawyersBoardStore(this).openLawyerDetailsId || "";
      if (!lawyerId || lawyerId === currentLawyerId) {
        return;
      }
      syncStateSliceValue(getLawyersBoardStore(this), this, "lawyerProfileReturnLawyerId", currentLawyerId);
      syncStateSliceValue(getLawyersBoardStore(this), this, "lawyerProfileReturnClientId", "");
      this.openLawyerDetails?.(lawyerId);
    },
    openClientProfileFromLawyer(clientId) {
      if (!clientId) {
        return;
      }
      const scrollY = getWorkspaceClientsScrollTop();
      this.preserveLawyersBoardUiStateForReturn?.();
      this.clientProfileReturnTab = "lawyers";
      this.clientProfileReturnScrollY = scrollY;
      this.selectedClientId = clientId;
      this.closeRegionMenu?.();
      this.closeStatusMenu?.();
      this.closeClientLawyerMenu?.();
      this.closeClientProfileStatusMenu?.();
      this.cancelClientProfileEdit?.();
      this.goToTab?.("clients");
      this.$nextTick?.(() => {
        window.requestAnimationFrame(() => {
          setWorkspaceClientsScrollTop(0);
        });
      });
    }
  };
}

const lawyersClientAssignmentController = {
  createLawyersClientAssignmentController
};

export { createLawyersClientAssignmentController, lawyersClientAssignmentController };
