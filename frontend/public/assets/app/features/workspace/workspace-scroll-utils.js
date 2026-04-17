function getWorkspaceClientsPanel() {
  return document.querySelector(".workspace__panel--clients");
}

function getWorkspaceClientsScrollTop() {
  const panel = getWorkspaceClientsPanel();
  if (panel) {
    return panel.scrollTop;
  }

  return window.scrollY || window.pageYOffset || 0;
}

function setWorkspaceClientsScrollTop(nextScrollTop) {
  const panel = getWorkspaceClientsPanel();
  const normalizedScrollTop = Number.isFinite(nextScrollTop) ? nextScrollTop : 0;

  if (panel) {
    panel.scrollTo({
      top: normalizedScrollTop,
      behavior: "auto"
    });
    return;
  }

  window.scrollTo({
    top: normalizedScrollTop,
    behavior: "auto"
  });
}

const workspaceScrollUtils = {
  getWorkspaceClientsPanel,
  getWorkspaceClientsScrollTop,
  setWorkspaceClientsScrollTop
};

export {
  getWorkspaceClientsPanel,
  getWorkspaceClientsScrollTop,
  setWorkspaceClientsScrollTop,
  workspaceScrollUtils
};
