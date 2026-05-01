import {
  LAWYER_BOARD_ROLE_FILTER_OPTIONS,
  buildInviteLawyerDraft,
  resolveLawyersGridColumnCount
} from "./lawyers-feature-config.js";
import { defineStateSliceAliases, syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { clientsSelectors } from "../clients/clients-selectors.js";
import { getClientsListStore } from "../clients/clients-store-access.js";
import { createLawyersDerivedState } from "./lawyers-feature-derived-state.js";
import { createLawyersClientAssignmentController } from "./lawyers-client-assignment-controller.js";
import { createLawyersDomainStores } from "./lawyers-domain-stores.js";
import { createLawyersInviteController } from "./lawyers-invite-controller.js";
import { createLawyersManagementController } from "./lawyers-management-controller.js";
import { lawyersSelectors } from "./lawyers-selectors.js";

function definePart(target, part) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(part));
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function createLawyersFeature(runtime) {
  const normalizeSearchValue = runtime?.normalizeSearchValue
    || ((value) => String(value || "").trim().toLowerCase());
  const derivedState = createLawyersDerivedState({
    lawyersSelectors,
    normalizeSearchValue
  });

  const { lawyersBoardStore, inviteLawyerStore } = createLawyersDomainStores();

  const feature = {
    lawyersBoardStore,
    inviteLawyerStore,
    ...lawyersBoardStore,
    ...inviteLawyerStore,

    initLawyersFeature(bootstrapData) {
      this.lawyers = lawyersSelectors.sortLawyersForBoard(
        Array.isArray(bootstrapData?.lawyers) ? bootstrapData.lawyers : []
      );
      this.isLawyersBoardOrderDirty = false;
      this.syncLawyersGridColumnCount();
      this.lawyersGridResizeHandler = () => this.syncLawyersGridColumnCount();
      window.addEventListener("resize", this.lawyersGridResizeHandler);
    },

    resetLawyersBoardUiState() {
      if (this.lawyerHighlightTimer) {
        window.clearTimeout(this.lawyerHighlightTimer);
      }

      this.lawyerHighlightTimer = null;
      this.highlightedLawyerId = "";
      this.isClientLawyerMenuOpen = false;
      this.lawyerBoardSearchQuery = "";
      this.lawyerBoardRoleFilter = "all";
      this.lawyerBoardRegionIdent = "";
      this.lawyerBoardRegionQuery = "";
      this.isLawyerBoardRegionMenuOpen = false;
      this.lawyerRegionQueries = {};
      this.openLawyerEditorId = "";
      this.openLawyerDetailsId = "";
      this.openLawyerRegionsMenuId = "";
      this.openLawyerSubordinatesMenuId = "";
      this.lawyersPage = 1;
      this.isLawyerProfileEditing = false;
      this.lawyerProfileDraft = { fullName: "", email: "" };
      this.lawyerProfileReturnClientId = "";
      this.lawyerProfileReturnLawyerId = "";
    },

    preserveLawyersBoardUiStateForReturn() {
      this.preservedLawyersBoardUiState = {
        lawyerBoardSearchQuery: this.lawyerBoardSearchQuery || "",
        lawyerBoardRoleFilter: this.lawyerBoardRoleFilter || "all",
        lawyerBoardRegionIdent: this.lawyerBoardRegionIdent || "",
        lawyerRegionQueries: { ...(this.lawyerRegionQueries || {}) },
        openLawyerEditorId: this.openLawyerEditorId || "",
        openLawyerDetailsId: this.openLawyerDetailsId || "",
        openLawyerRegionsMenuId: this.openLawyerRegionsMenuId || "",
        openLawyerSubordinatesMenuId: this.openLawyerSubordinatesMenuId || ""
      };
    },

    restorePreservedLawyersBoardUiState() {
      const preservedState = this.preservedLawyersBoardUiState;
      if (!preservedState) {
        return;
      }

      this.lawyerRegionQueries = { ...(preservedState.lawyerRegionQueries || {}) };
      this.lawyerBoardSearchQuery = preservedState.lawyerBoardSearchQuery || "";
      this.lawyerBoardRoleFilter = preservedState.lawyerBoardRoleFilter || "all";
      this.lawyerBoardRegionIdent = preservedState.lawyerBoardRegionIdent || "";
      this.lawyerBoardRegionQuery = "";
      this.isLawyerBoardRegionMenuOpen = false;
      this.openLawyerEditorId = preservedState.openLawyerEditorId || "";
      this.openLawyerDetailsId = preservedState.openLawyerDetailsId || "";
      this.openLawyerRegionsMenuId = preservedState.openLawyerRegionsMenuId || "";
      this.openLawyerSubordinatesMenuId = preservedState.openLawyerSubordinatesMenuId || "";
      this.preservedLawyersBoardUiState = null;
    },

    clearPreservedLawyersBoardUiState() {
      this.preservedLawyersBoardUiState = null;
    },

    destroyLawyersFeature() {
      this.resetLawyersBoardUiState();
      this.clearPreservedLawyersBoardUiState();
      this.isInviteLawyerOpen = false;
      if (this.lawyersGridResizeHandler) {
        window.removeEventListener("resize", this.lawyersGridResizeHandler);
      }
      this.lawyersGridResizeHandler = null;
      this.inviteLawyerRegionQuery = "";
    },

    get isLawyersTab() {
      return this.currentTab === "lawyers";
    },

    get lawyersSummary() {
      return derivedState.getLawyersBaseDerivedState(this).summary;
    },

    get lawyersSummaryCards() {
      return derivedState.getLawyersBaseDerivedState(this).summaryCards;
    },

    get lawyersWithStats() {
      return derivedState.getLawyersBaseDerivedState(this).lawyersWithStats;
    },

    get filteredLawyersWithStats() {
      return derivedState.getFilteredLawyersWithStats(this);
    },

    get totalLawyerPages() {
      return Math.max(1, Math.ceil((this.filteredLawyersWithStats || []).length / this.lawyersPerPage));
    },

    get paginatedLawyersWithStats() {
      const cache = this._lawyersDerivedCache || (this._lawyersDerivedCache = {});
      const filtered = this.filteredLawyersWithStats || [];
      const perPage = this.lawyersPerPage;
      const page = Math.max(1, Math.min(this.lawyersPage, this.totalLawyerPages));
      const start = (page - 1) * perPage;

      if (
        cache.paginatedSource === filtered
        && cache.paginatedPage === page
        && cache.paginatedPerPage === perPage
      ) {
        return cache.paginated;
      }

      cache.paginatedSource = filtered;
      cache.paginatedPage = page;
      cache.paginatedPerPage = perPage;
      cache.paginated = filtered.slice(start, start + perPage);
      return cache.paginated;
    },

    get lawyersWithStatsMap() {
      return derivedState.getLawyersBaseDerivedState(this).lawyersWithStatsMap;
    },

    get activeLawyerDetails() {
      return this.openLawyerDetailsId
        ? (this.lawyersWithStatsMap?.[this.openLawyerDetailsId] || null)
        : null;
    },

    get lawyerBoardFilterOptions() {
      return LAWYER_BOARD_ROLE_FILTER_OPTIONS;
    },

      get lawyerBoardEffectiveRegionIdent() {
        const explicitRegionIdent = String(this.lawyerBoardRegionIdent || "").trim();
        if (explicitRegionIdent) {
          return explicitRegionIdent;
        }

        const selectedRegionIdent = String(getClientsListStore(this).selectedRegionIdent || "all").trim() || "all";
        return selectedRegionIdent !== "all" ? selectedRegionIdent : "all";
      },

    get lawyerBoardFilteredRegionOptions() {
      return clientsSelectors.getFilteredRegionOptions(
        this.sortedRegionOptions,
        this.lawyerBoardRegionQuery,
        normalizeSearchValue
      );
    },

    get lawyerBoardSelectedRegionOption() {
      const regionIdent = this.lawyerBoardEffectiveRegionIdent;

      if (regionIdent === "all") {
        return null;
      }

      return (Array.isArray(this.sortedRegionOptions) ? this.sortedRegionOptions : [])
        .find((option) => option?.ident === regionIdent) || null;
    },

    get lawyerBoardSelectedRegionLabel() {
      return this.lawyerBoardSelectedRegionOption?.name || "Все области";
    },

    get hasLawyerBoardFilters() {
      return Boolean(
        String(this.lawyerBoardSearchQuery || "").trim()
        || this.lawyerBoardRoleFilter !== "all"
        || this.lawyerBoardEffectiveRegionIdent !== "all"
      );
    },

    get lawyersBoardColumns() {
      return derivedState.getLawyersBoardColumns(this);
    },

    get lawyersBoardSections() {
      return derivedState.buildLawyersBoardSections(this.filteredLawyersWithStats);
    },

    get clientLawyerOptions() {
      const cache = derivedState.getLawyersDerivedCache(this);

      if (cache.assignableLawyersRef === this.lawyers) {
        return cache.assignableLawyers;
      }

      cache.assignableLawyersRef = this.lawyers;
      cache.assignableLawyers = lawyersSelectors.getAssignableLawyers(this.lawyers);

      return cache.assignableLawyers;
    },

    get inviteLawyerFilteredRegionOptions() {
      return clientsSelectors.getFilteredRegionOptions(
        this.sortedRegionOptions,
        this.inviteLawyerRegionQuery,
        normalizeSearchValue
      );
    },

    getLawyerFilteredRegionOptions(lawyerId) {
      return clientsSelectors.getFilteredRegionOptions(
        this.sortedRegionOptions,
        this.lawyerRegionQueries?.[lawyerId] || "",
        normalizeSearchValue
      );
    },

    get selectedClientLawyer() {
      const lawyerId = this.selectedClientProfile?.lawyerId
        || this.clientProfileDirectory?.[this.selectedClientId]?.lawyerId
        || "";

      return lawyersSelectors.getLawyerById(this.lawyers, lawyerId);
    },

    get createClientSelectedLawyer() {
      const lawyerId = this.createClientDraft?.lawyerId || "";
      return lawyersSelectors.getLawyerById(this.lawyers, lawyerId);
    },

    get inviteLawyerCanSave() {
      const fullName = String(this.inviteLawyerDraft.fullName || "").trim();
      const email = String(this.inviteLawyerDraft.email || "").trim();
      const hasRegions = !this.inviteLawyerDraft.isRegional || (this.inviteLawyerDraft.regionIdents || []).length > 0;

      return Boolean(fullName && email && hasRegions);
    },

    get invitedLawyerResult() {
      return lawyersSelectors.getLawyerById(this.lawyers, this.inviteLawyerGeneratedLawyerId);
    },

    getLawyerStatItems(lawyer) {
      return lawyer?.statItems || [];
    },

    setLawyerBoardRoleFilter(filterValue) {
      const isKnownFilter = LAWYER_BOARD_ROLE_FILTER_OPTIONS.some((option) => option.value === filterValue);
      this.lawyerBoardRoleFilter = isKnownFilter ? filterValue : "all";
    },

    toggleLawyerBoardRegionMenu() {
      this.isLawyerBoardRegionMenuOpen = !this.isLawyerBoardRegionMenuOpen;
      if (!this.isLawyerBoardRegionMenuOpen) {
        this.lawyerBoardRegionQuery = "";
      }
    },

    closeLawyerBoardRegionMenu() {
      this.isLawyerBoardRegionMenuOpen = false;
      this.lawyerBoardRegionQuery = "";
    },

    selectLawyerBoardRegion(regionIdent) {
      this.lawyerBoardRegionIdent = String(regionIdent || "all").trim() || "all";
      this.lawyersPage = 1;
      this.closeLawyerBoardRegionMenu();
    },

    goToNextLawyersPage() {
      this.lawyersPage = Math.min(this.lawyersPage + 1, this.totalLawyerPages);
    },

    goToPreviousLawyersPage() {
      this.lawyersPage = Math.max(this.lawyersPage - 1, 1);
    },

    resetLawyersPagination() {
      this.lawyersPage = 1;
    },

    clearLawyerBoardFilters() {
      this.lawyerBoardSearchQuery = "";
      this.lawyerBoardRoleFilter = "all";
      this.lawyerBoardRegionIdent = "";
      this.lawyerBoardRegionQuery = "";
      this.isLawyerBoardRegionMenuOpen = false;
      this.lawyersPage = 1;
    },

    syncLawyersGridColumnCount() {
      this.lawyersGridColumnCount = resolveLawyersGridColumnCount();
    },

    goBackFromLawyerProfile() {
      const returnClientId = lawyersBoardStore.lawyerProfileReturnClientId || "";
      const returnLawyerId = lawyersBoardStore.lawyerProfileReturnLawyerId || "";
      this.cancelLawyerProfileEdit();
      syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileReturnClientId", "");
      syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileReturnLawyerId", "");
      if (returnLawyerId) {
        this.openLawyerDetails(returnLawyerId);
        return;
      }
      this.closeLawyerDetails();
      if (returnClientId) {
        this.selectedClientId = returnClientId;
        this.closeClientLawyerMenu?.();
        this.goToTab?.("clients");
      }
    },

    startLawyerProfileEdit() {
      if (!this.activeLawyerDetails) {
        return;
      }
      syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileDraft", {
        fullName: this.activeLawyerDetails.fullName || "",
        email: this.activeLawyerDetails.email || ""
      });
      syncStateSliceValue(lawyersBoardStore, this, "isLawyerProfileEditing", true);
    },

    cancelLawyerProfileEdit() {
      syncStateSliceValue(lawyersBoardStore, this, "isLawyerProfileEditing", false);
      syncStateSliceValue(lawyersBoardStore, this, "lawyerProfileDraft", { fullName: "", email: "" });
    },

    async saveLawyerProfile() {
      const lawyerId = this.activeLawyerDetails?.id;
      if (!lawyerId) {
        return;
      }
      const draft = lawyersBoardStore.lawyerProfileDraft;
      const fullName = String(draft.fullName || "").trim();
      const email = String(draft.email || "").trim();
      if (!fullName || !email) {
        return;
      }
      await this.commitWorkspaceMutation?.("updateLawyer", { lawyerId, fullName, email });
      syncStateSliceValue(lawyersBoardStore, this, "lawyers", lawyersBoardStore.lawyers.map((l) =>
        l.id === lawyerId ? { ...l, fullName, email } : l
      ));
      syncStateSliceValue(lawyersBoardStore, this, "isLawyerProfileEditing", false);
    },

    normalizeLawyersBoardOrder() {
      if (!this.isLawyersBoardOrderDirty) {
        return;
      }

      this.lawyers = lawyersSelectors.sortLawyersForBoard(this.lawyers);
      this.isLawyersBoardOrderDirty = false;
    }
  };

  defineStateSliceAliases(lawyersBoardStore, feature, [
    "lawyers",
    "lawyersGridColumnCount",
    "lawyersGridResizeHandler",
    "lawyerBoardSearchQuery",
    "lawyerBoardRoleFilter",
    "lawyerBoardRegionIdent",
    "lawyerBoardRegionQuery",
    "isLawyerBoardRegionMenuOpen",
    "lawyerRegionQueries",
    "openLawyerEditorId",
    "openLawyerDetailsId",
    "openLawyerRegionsMenuId",
    "openLawyerSubordinatesMenuId",
    "preservedLawyersBoardUiState",
    "isLawyersBoardOrderDirty",
    "isClientLawyerMenuOpen",
    "highlightedLawyerId",
    "lawyerHighlightTimer",
    "lawyersPage",
    "lawyersPerPage",
    "_lawyersDerivedCache",
    "isLawyerProfileEditing",
    "lawyerProfileDraft",
    "lawyerProfileReturnClientId",
    "lawyerProfileReturnLawyerId"
  ]);

  defineStateSliceAliases(inviteLawyerStore, feature, [
    "isInviteLawyerOpen",
    "inviteLawyerDraft",
    "inviteLawyerRegionQuery",
    "inviteLawyerAvatarDraft",
    "inviteLawyerGeneratedLink",
    "inviteLawyerGeneratedLawyerId",
    "inviteLawyerLinkCopied"
  ]);

  definePart(feature, createLawyersInviteController({
    buildInviteLawyerDraft,
    readFileAsDataUrl
  }));
  definePart(feature, createLawyersManagementController({
    lawyersSelectors
  }));
  definePart(feature, createLawyersClientAssignmentController({
    lawyersSelectors
  }));

  return feature;
}

const lawyersFeatureApi = {
  createLawyersFeature
};

export { createLawyersFeature, lawyersFeatureApi };
