import { createStateSlice } from "../../runtime/state-slice-utils.js";
import { buildInviteLawyerDraft } from "./lawyers-feature-config.js";

function createLawyersDomainStores() {
  const lawyersBoardStore = createStateSlice({
    lawyers: [],
    lawyersGridColumnCount: 4,
    lawyersGridResizeHandler: null,
    lawyerBoardSearchQuery: "",
    lawyerBoardRoleFilter: "all",
    lawyerBoardRegionIdent: "",
    lawyerBoardRegionQuery: "",
    isLawyerBoardRegionMenuOpen: false,
    lawyerRegionQueries: {},
    openLawyerEditorId: "",
    openLawyerDetailsId: "",
    openLawyerRegionsMenuId: "",
    openLawyerSubordinatesMenuId: "",
    preservedLawyersBoardUiState: null,
    isLawyersBoardOrderDirty: false,
    isClientLawyerMenuOpen: false,
    highlightedLawyerId: "",
    lawyerHighlightTimer: null,
    lawyersPage: 1,
    lawyersPerPage: 6,
    _lawyersDerivedCache: null,
    isLawyerProfileEditing: false,
    lawyerProfileDraft: { fullName: "", email: "" },
    lawyerProfileReturnClientId: "",
    lawyerProfileReturnLawyerId: ""
  });

  const inviteLawyerStore = createStateSlice({
    isInviteLawyerOpen: false,
    inviteLawyerDraft: buildInviteLawyerDraft(),
    inviteLawyerRegionQuery: "",
    inviteLawyerAvatarDraft: "",
    inviteLawyerGeneratedLink: "",
    inviteLawyerGeneratedLawyerId: "",
    inviteLawyerLinkCopied: false
  });

  return {
    lawyersBoardStore,
    inviteLawyerStore
  };
}

export { createLawyersDomainStores };
