function normalizeAuthBootstrap(payload, fallbackCodeLength) {
  return {
    demoEmail: payload?.demoEmail || "",
    demoPassword: payload?.demoPassword || "",
    codeLength: payload?.codeLength || fallbackCodeLength
  };
}

function normalizeWorkspaceBootstrap(payload) {
  return {
    account: {
      name: payload?.account?.name || "",
      role: payload?.account?.role || "",
      email: payload?.account?.email || "",
      avatarUrl: payload?.account?.avatarUrl || "",
      assignedRegionIdent: payload?.account?.assignedRegionIdent || "",
      assignedRegionName: payload?.account?.assignedRegionName || ""
    },
    workspace: Object.freeze(payload?.workspace || {}),
    clientStatuses: Object.freeze(payload?.clientStatuses || {}),
    lawyers: Object.freeze(payload?.lawyers || []),
    regionCourtDirectory: Object.freeze(payload?.regionCourtDirectory || {}),
    regionDocumentDirectory: Object.freeze(payload?.regionDocumentDirectory || {}),
    clientProfileDirectory: Object.freeze(payload?.clientProfileDirectory || {}),
    clientDocumentDirectory: Object.freeze(payload?.clientDocumentDirectory || {}),
    tasks: Object.freeze(payload?.tasks || []),
    activityLog: Object.freeze(payload?.activityLog || []),
    clients: Object.freeze(payload?.clients || [])
  };
}

function normalizeWorkspaceMutation(payload) {
  const normalized = {};
  const source = payload && typeof payload === "object" ? payload : {};

  if (Object.prototype.hasOwnProperty.call(source, "account")) {
    normalized.account = {
      name: source?.account?.name || "",
      role: source?.account?.role || "",
      email: source?.account?.email || "",
      avatarUrl: source?.account?.avatarUrl || "",
      assignedRegionIdent: source?.account?.assignedRegionIdent || "",
      assignedRegionName: source?.account?.assignedRegionName || ""
    };
  }

  [
    "workspace",
    "clientStatuses",
    "lawyers",
    "regionCourtDirectory",
    "regionDocumentDirectory",
    "clientProfileDirectory",
    "clientDocumentDirectory",
    "tasks",
    "activityLog",
    "clients",
    "uploadedRegionDocuments",
    "uploadedClientDocuments",
    "createdClientId",
    "createdTaskId",
    "createdLawyerId",
    "createdCourtId",
    "removedPendingCourt",
    "isLawyersBoardOrderDirty"
  ].forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      normalized[key] = source[key];
    }
  });

  return normalized;
}

const apiContracts = {
  auth: {
    bootstrap: "/auth/bootstrap",
    requestCode: "/auth/request-code",
    verifyCode: "/auth/verify-code"
  },
  workspace: {
    bootstrap: "/workspace/bootstrap",
    mutations: {
      updateAccount: "/workspace/account/update",
      createClient: "/workspace/clients/create",
      updateClientProfile: "/workspace/clients/update",
      deleteClient: "/workspace/clients/delete",
      uploadClientDocument: "/workspace/clients/documents/upload",
      removeClientDocument: "/workspace/clients/documents/delete",
      uploadRegionDocument: "/workspace/regions/documents/upload",
      removeRegionDocument: "/workspace/regions/documents/delete",
      discardPendingNewCourts: "/workspace/courts/pending/discard",
      removePendingCourt: "/workspace/courts/pending/delete",
      saveRegionCourt: "/workspace/courts/update",
      deleteRegionCourt: "/workspace/courts/delete",
      addRegionCourt: "/workspace/courts/create",
      createLawyer: "/workspace/lawyers/create",
      issueLawyerAccount: "/workspace/lawyers/accounts/issue",
      deleteLawyer: "/workspace/lawyers/delete",
      createClientTask: "/workspace/tasks/create",
      updateClientTask: "/workspace/tasks/update",
      deleteClientTask: "/workspace/tasks/delete",
      completeClientTask: "/workspace/tasks/complete",
      updateLawyerRegionalStatus: "/workspace/lawyers/regional-status",
      toggleLawyerRegion: "/workspace/lawyers/regions/toggle",
      assignSubordinateLawyer: "/workspace/lawyers/subordinates/assign",
      removeSubordinateLawyer: "/workspace/lawyers/subordinates/remove",
      updateClientLawyer: "/workspace/clients/lawyer/update"
    }
  },
  normalizeAuthBootstrap,
  normalizeWorkspaceBootstrap,
  normalizeWorkspaceMutation
};

export {
  apiContracts,
  normalizeAuthBootstrap,
  normalizeWorkspaceBootstrap,
  normalizeWorkspaceMutation
};
