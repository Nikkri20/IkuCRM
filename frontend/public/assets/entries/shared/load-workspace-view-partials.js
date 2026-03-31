const WORKSPACE_PARTIALS = {
  organizer: new URL("../../views/workspace/organizer-view.html", import.meta.url),
  "organizer-calendar": new URL("../../views/workspace/organizer/organizer-calendar.html", import.meta.url),
  "organizer-day-modal": new URL("../../views/workspace/organizer/organizer-day-modal.html", import.meta.url),
  "organizer-upcoming-tasks": new URL("../../views/workspace/organizer/organizer-upcoming-tasks.html", import.meta.url),
  clients: new URL("../../views/workspace/clients-view.html", import.meta.url),
  lawyers: new URL("../../views/workspace/lawyers-view.html", import.meta.url),
  "workspace-task-modal": new URL("../../views/workspace/shared/workspace-task-modal.html", import.meta.url),
  "shared-task-modal-form": new URL("../../views/workspace/shared/task-modal-form.html", import.meta.url),
  "shared-lawyer-stat-items": new URL("../../views/workspace/shared/lawyer-stat-items.html", import.meta.url),
  "shared-lawyer-region-chips": new URL("../../views/workspace/shared/lawyer-region-chips.html", import.meta.url),
  "account-profile-modal": new URL("../../views/workspace/shared/account-profile-modal.html", import.meta.url),
  "account-theme-picker": new URL("../../views/workspace/shared/account-theme-picker.html", import.meta.url),
  "activity-history-modal": new URL("../../views/workspace/shared/activity-history-modal.html", import.meta.url),
  "shared-empty-state": new URL("../../views/workspace/shared/empty-state.html", import.meta.url),
  "shared-action-button": new URL("../../views/workspace/shared/action-button.html", import.meta.url),
  "shared-panel-actions": new URL("../../views/workspace/shared/panel-actions.html", import.meta.url),
  "lawyers-board": new URL("../../views/workspace/lawyers/lawyers-board.html", import.meta.url),
  "lawyers-task-modal": new URL("../../views/workspace/lawyers/lawyers-task-modal.html", import.meta.url),
  "lawyer-details-modal": new URL("../../views/workspace/lawyers/lawyer-details-modal.html", import.meta.url),
  "lawyer-invite-modal": new URL("../../views/workspace/lawyers/lawyer-invite-modal.html", import.meta.url),
  "lawyer-profile-view": new URL("../../views/workspace/lawyers/lawyer-profile-view.html", import.meta.url),
  "lawyer-profile-topbar": new URL("../../views/workspace/lawyers/lawyer-profile-topbar.html", import.meta.url),
  "lawyer-profile-main-card": new URL("../../views/workspace/lawyers/lawyer-profile-main-card.html", import.meta.url),
  "lawyer-profile-clients-panel": new URL("../../views/workspace/lawyers/lawyer-profile-clients-panel.html", import.meta.url),
  "lawyer-profile-team-panel": new URL("../../views/workspace/lawyers/lawyer-profile-team-panel.html", import.meta.url),
  "lawyer-profile-history-panel": new URL("../../views/workspace/lawyers/lawyer-profile-history-panel.html", import.meta.url),
  "clients-profile": new URL("../../views/workspace/clients/client-profile-view.html", import.meta.url),
  "client-profile-topbar": new URL("../../views/workspace/clients/client-profile-topbar.html", import.meta.url),
  "client-profile-main-card": new URL("../../views/workspace/clients/client-profile-main-card.html", import.meta.url),
  "client-profile-files-panel": new URL("../../views/workspace/clients/client-profile-files-panel.html", import.meta.url),
  "client-profile-tasks-panel": new URL("../../views/workspace/clients/client-profile-tasks-panel.html", import.meta.url),
  "client-profile-lawyer-panel": new URL("../../views/workspace/clients/client-profile-lawyer-panel.html", import.meta.url),
  "clients-list": new URL("../../views/workspace/clients/clients-list-view.html", import.meta.url),
  "clients-map-card": new URL("../../views/workspace/clients/clients-map-card.html", import.meta.url),
  "clients-region-inspector": new URL("../../views/workspace/clients/clients-region-inspector.html", import.meta.url),
  "clients-data-block": new URL("../../views/workspace/clients/clients-data-block.html", import.meta.url),
  "create-client-form": new URL("../../views/workspace/clients/create-client-form.html", import.meta.url),
  "create-client-lawyer-section": new URL("../../views/workspace/clients/create-client-lawyer-section.html", import.meta.url),
  "create-client-documents-section": new URL("../../views/workspace/clients/create-client-documents-section.html", import.meta.url),
  "clients-modals": new URL("../../views/workspace/clients/client-modals.html", import.meta.url)
};

const WORKSPACE_VIEW_PARTIALS = [
  {
    slot: "organizer",
    partialKey: "organizer"
  },
  {
    slot: "shell-modals",
    partialKey: "account-profile-modal"
  },
  {
    slot: "workspace-modals",
    partialKey: "workspace-task-modal"
  },
  {
    slot: "clients",
    partialKey: "clients"
  },
  {
    slot: "lawyers",
    partialKey: "lawyers"
  },
  {
    slot: "clients-modals",
    partialKey: "clients-modals"
  },
  {
    slot: "lawyers-modals",
    partialKey: "lawyer-invite-modal"
  },
  {
    slot: "activity-history-modal",
    partialKey: "activity-history-modal"
  }
];

let areWorkspaceViewPartialsLoaded = false;
const workspacePartialMarkupCache = new Map();

function isClientsWorkspacePage() {
  return document.body?.dataset.page === "clients";
}

function getWorkspaceViewSlot(slot) {
  return document.querySelector(`[data-iku-view-slot="${slot}"]`);
}

function getWorkspacePartialUrl(partialKey) {
  const partialUrl = WORKSPACE_PARTIALS[partialKey];
  if (!partialUrl) {
    throw new Error(`Workspace partial "${partialKey}" is not registered`);
  }

  return partialUrl;
}

async function fetchWorkspaceViewPartial(partialKey) {
  if (workspacePartialMarkupCache.has(partialKey)) {
    return workspacePartialMarkupCache.get(partialKey);
  }

  const response = await fetch(getWorkspacePartialUrl(partialKey));
  if (!response.ok) {
    throw new Error(`Failed to load workspace partial: ${partialKey}`);
  }

  const markup = await response.text();
  workspacePartialMarkupCache.set(partialKey, markup);
  return markup;
}

function getNestedPartialHolders(rootElement) {
  const nestedPartialHolders = [...rootElement.querySelectorAll("[data-iku-partial-key]")];
  const templateElements = [];

  if (rootElement instanceof HTMLTemplateElement) {
    templateElements.push(rootElement);
  }

  templateElements.push(...rootElement.querySelectorAll("template"));

  templateElements.forEach((templateElement) => {
    nestedPartialHolders.push(...templateElement.content.querySelectorAll("[data-iku-partial-key]"));
  });

  return nestedPartialHolders;
}

async function loadNestedWorkspacePartials(rootElement) {
  const nestedPartialHolders = getNestedPartialHolders(rootElement);
  for (const partialHolder of nestedPartialHolders) {
    const partialKey = partialHolder.dataset.ikuPartialKey;
    if (!partialKey) {
      continue;
    }

    partialHolder.innerHTML = (await fetchWorkspaceViewPartial(partialKey)).trim();
    await loadNestedWorkspacePartials(partialHolder);
  }
}

export async function loadWorkspaceViewPartials() {
  if (areWorkspaceViewPartialsLoaded || !isClientsWorkspacePage()) {
    return;
  }

  const slotEntries = WORKSPACE_VIEW_PARTIALS.map((partial) => {
    const slotElement = getWorkspaceViewSlot(partial.slot);
    if (!slotElement) {
      throw new Error(`Workspace view slot "${partial.slot}" is missing`);
    }

    return {
      ...partial,
      slotElement
    };
  });

  const markupList = await Promise.all(slotEntries.map((entry) => fetchWorkspaceViewPartial(entry.partialKey)));

  slotEntries.forEach((entry, index) => {
    entry.slotElement.innerHTML = markupList[index].trim();
  });

  await loadNestedWorkspacePartials(document.body);

  areWorkspaceViewPartialsLoaded = true;
}
