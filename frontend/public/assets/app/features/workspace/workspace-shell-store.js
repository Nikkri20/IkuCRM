import { createStateSlice } from "../../runtime/state-slice-utils.js";

function createWorkspaceShellStore(dependencies) {
  const {
    currentTab,
    workspaceRepository
  } = dependencies;

  return createStateSlice({
    currentTab,
    tabContent: {},
    hashListener: null,
    popStateListener: null,
    clientsTabRenderFrame: null,
    clientsTabRenderTimer: null,
    workspaceRepository,
    isWorkspaceLoading: false,
    workspaceLoadError: ""
  });
}

export { createWorkspaceShellStore };
