import { getLawyersBoardStore } from "./lawyers-store-access.js";
import { getClientsListStore, getClientProfileStore } from "../clients/clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";

function sortClientsByName(items) {
  return [...(Array.isArray(items) ? items : [])].sort((left, right) =>
    String(left?.fullName || "").localeCompare(String(right?.fullName || ""), "ru")
  );
}

function createLawyersManagementController(dependencies) {
  const { lawyersSelectors } = dependencies;

  return {
    getLawyerStats(lawyerId) {
      return this.lawyersWithStatsMap?.[lawyerId] || null;
    },
    isLawyerEditing(lawyerId) {
      return getLawyersBoardStore(this).openLawyerEditorId === lawyerId;
    },
    isLawyerExpanded(lawyerId) {
      return getLawyersBoardStore(this).openLawyerDetailsId === lawyerId;
    },
    isLawyerCardInteractiveTarget(target) {
      return Boolean(target?.closest?.("button, a, input, label, select, textarea, [role='button']"));
    },
    handleLawyerCardSurfaceAction(event, lawyerId) {
      if (!lawyerId || this.isLawyerEditing(lawyerId) || this.isLawyerCardInteractiveTarget(event?.target)) {
        return;
      }
      this.openLawyerDetails(lawyerId);
    },
    openLawyerDetails(lawyerId) {
      if (!lawyerId || this.isLawyerEditing(lawyerId)) {
        return;
      }
      syncStateSliceValue(getLawyersBoardStore(this), this, "openLawyerDetailsId", lawyerId);
      this.commitWorkspaceNavigationState?.({ stateOverrides: { tab: "lawyers", openLawyerDetailsId: lawyerId } });
    },
    closeLawyerDetails() {
      syncStateSliceValue(getLawyersBoardStore(this), this, "openLawyerDetailsId", "");
      if (this.currentTab === "lawyers" && !this.selectedClientId) {
        this.commitWorkspaceNavigationState?.({ stateOverrides: { tab: "lawyers", openLawyerDetailsId: "" } });
      }
    },
    toggleLawyerExpanded(lawyerId) {
      if (this.isLawyerExpanded(lawyerId)) {
        this.closeLawyerDetails();
        return;
      }
      this.openLawyerDetails(lawyerId);
    },
    toggleLawyerEditing(lawyerId) {
      const lawyersBoardStore = getLawyersBoardStore(this);
      const currentEditorId = lawyersBoardStore.openLawyerEditorId;
      const isClosingCurrent = currentEditorId === lawyerId;
      const nextQueries = { ...(lawyersBoardStore.lawyerRegionQueries || {}) };
      if (currentEditorId) {
        delete nextQueries[currentEditorId];
      }
      if (isClosingCurrent) {
        syncStateSliceValue(lawyersBoardStore, this, "openLawyerEditorId", "");
        syncStateSliceValue(lawyersBoardStore, this, "lawyerRegionQueries", nextQueries);
        return;
      }
      syncStateSliceValue(lawyersBoardStore, this, "openLawyerEditorId", lawyerId);
      if (lawyersBoardStore.openLawyerDetailsId === lawyerId) {
        syncStateSliceValue(lawyersBoardStore, this, "openLawyerDetailsId", "");
      }
      nextQueries[lawyerId] = "";
      syncStateSliceValue(lawyersBoardStore, this, "lawyerRegionQueries", nextQueries);
    },
    async requestLawyerRegionalStatusChange(lawyerId, nextIsRegional) {
      const currentLawyer = this.lawyers.find((item) => item.id === lawyerId);
      if (!currentLawyer || currentLawyer.isRegional === Boolean(nextIsRegional)) {
        return;
      }
      const actionLabel = nextIsRegional
        ? "выдать права регионального юриста"
        : "снять права регионального юриста";
      const effectLabel = nextIsRegional
        ? "Юрист сможет вести регионы и назначать подчиненных."
        : "У юриста останется только работа с клиентами.";
      if (!window.confirm(`${actionLabel} для "${currentLawyer.fullName}"?\n\n${effectLabel}`)) {
        return;
      }
      await this.toggleLawyerRegionalStatus(lawyerId, Boolean(nextIsRegional));
      window.alert?.(`Подтвердите изменение роли по письму, которое отправлено на ${currentLawyer.email}.`);
    },
    getAvailableSubordinateOptions(managerLawyerId) {
      return lawyersSelectors.getAvailableSubordinateLawyers(this.lawyers, managerLawyerId);
    },
    getSelectableSubordinateOptions(managerLawyerId) {
      const managerLawyer = this.lawyers.find((lawyer) => lawyer.id === managerLawyerId);
      const selectedIds = managerLawyer?.subordinateIds || [];
      const managerMap = lawyersSelectors.buildSubordinateManagerMap(this.lawyers);
      const lawyerMap = Object.fromEntries((Array.isArray(this.lawyers) ? this.lawyers : []).map((lawyer) => [lawyer.id, lawyer]));
      return sortClientsByName((Array.isArray(this.lawyers) ? this.lawyers : [])
        .filter((lawyer) => lawyer && lawyer.id !== managerLawyerId && !lawyer.isRegional)
        .map((lawyer) => {
          const assignedManagerId = managerMap[lawyer.id] || "";
          const isSelected = selectedIds.includes(lawyer.id);
          const assignedManagerName = lawyerMap[assignedManagerId]?.fullName || "";
          return {
            ...lawyer,
            assignedManagerId,
            assignedManagerName,
            isSelected,
            isUnavailable: Boolean(assignedManagerId && assignedManagerId !== managerLawyerId)
          };
        }));
    },
    getSelectableClientOptions(lawyerId) {
      const clientsListStore = getClientsListStore(this);
      const clientProfileStore = getClientProfileStore(this);
      const statusCatalog = clientsListStore.statusCatalog || this.clientStatuses || {};
      const lawyerMap = Object.fromEntries((Array.isArray(this.lawyers) ? this.lawyers : []).map((lawyer) => [lawyer.id, lawyer]));
      return sortClientsByName((Array.isArray(clientsListStore.clients) ? clientsListStore.clients : [])
        .map((client) => {
          const assignedLawyerId = clientProfileStore.clientProfileDirectory?.[client.id]?.lawyerId || "";
          return {
            ...client,
            assignedLawyerId,
            assignedLawyerName: lawyerMap[assignedLawyerId]?.fullName || "",
            statusLabel: statusCatalog?.[client.statusKey]?.label || client.statusKey,
            statusTone: statusCatalog?.[client.statusKey]?.tone || "new",
            isSelected: assignedLawyerId === lawyerId,
            isUnavailable: Boolean(assignedLawyerId && assignedLawyerId !== lawyerId)
          };
        }));
    },
    getAvailableClientOptions(lawyerId) {
      return this.getSelectableClientOptions(lawyerId).filter((client) => !client.isSelected);
    },
    async assignClientToLawyer(lawyerId, clientId) {
      if (!lawyerId || !clientId) {
        return;
      }
      const lawyer = getLawyersBoardStore(this).lawyers.find((item) => item.id === lawyerId);
      const client = getClientsListStore(this).clients.find((item) => item.id === clientId);
      if (!window.confirm(`Добавить клиента "${client?.fullName || "клиент"}" юристу "${lawyer?.fullName || "юрист"}"?`)) {
        return;
      }
      await this.commitWorkspaceMutation?.("updateClientLawyer", { clientId, lawyerId });
    },
    async unassignClientFromLawyer(lawyerId, clientId) {
      if (!lawyerId || !clientId) {
        return;
      }
      const assignedLawyerId = getClientProfileStore(this).clientProfileDirectory?.[clientId]?.lawyerId || "";
      if (assignedLawyerId !== lawyerId) {
        return;
      }
      const lawyer = getLawyersBoardStore(this).lawyers.find((item) => item.id === lawyerId);
      const client = getClientsListStore(this).clients.find((item) => item.id === clientId);
      if (!window.confirm(`Убрать клиента "${client?.fullName || "клиент"}" у юриста "${lawyer?.fullName || "юрист"}"?`)) {
        return;
      }
      await this.commitWorkspaceMutation?.("updateClientLawyer", { clientId, lawyerId: "" });
    },
    async toggleClientAssignment(lawyerId, clientId) {
      const assignedLawyerId = getClientProfileStore(this).clientProfileDirectory?.[clientId]?.lawyerId || "";
      if (assignedLawyerId && assignedLawyerId !== lawyerId) {
        return;
      }
      if (assignedLawyerId === lawyerId) {
        await this.unassignClientFromLawyer(lawyerId, clientId);
        return;
      }
      await this.assignClientToLawyer(lawyerId, clientId);
    },
    async issueLawyerAccount(lawyerId, role) {
      const lawyersBoardStore = getLawyersBoardStore(this);
      const lawyer = lawyersBoardStore.lawyers.find((item) => item.id === lawyerId);
      if (!lawyer) {
        return;
      }

      await this.commitWorkspaceMutation?.("issueLawyerAccount", { lawyerId, role });

      syncStateSliceValue(lawyersBoardStore, this, "lawyers", lawyersBoardStore.lawyers.map((item) =>
        item.id === lawyerId ? { ...item, invitePending: false } : item
      ));
    },

    async deleteLawyer(lawyerId) {
      const lawyersBoardStore = getLawyersBoardStore(this);
      const lawyer = lawyersBoardStore.lawyers.find((item) => item.id === lawyerId);
      if (!lawyer) {
        return;
      }
      if (!window.confirm(`\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u044e\u0440\u0438\u0441\u0442\u0430 ${lawyer.fullName}?`)) {
        return;
      }
      await this.commitWorkspaceMutation?.("deleteLawyer", { lawyerId });
      if (lawyersBoardStore.highlightedLawyerId === lawyerId) {
        syncStateSliceValue(lawyersBoardStore, this, "highlightedLawyerId", "");
      }
      if (lawyersBoardStore.openLawyerEditorId === lawyerId) {
        syncStateSliceValue(lawyersBoardStore, this, "openLawyerEditorId", "");
      }
      if (lawyersBoardStore.openLawyerDetailsId === lawyerId) {
        syncStateSliceValue(lawyersBoardStore, this, "openLawyerDetailsId", "");
      }
      this.closeClientLawyerMenu?.();
    },
    async toggleLawyerRegionalStatus(lawyerId, forcedIsRegional = null) {
      const currentLawyer = getLawyersBoardStore(this).lawyers.find((item) => item.id === lawyerId);
      if (!currentLawyer) {
        return;
      }
      const nextIsRegional = typeof forcedIsRegional === "boolean" ? forcedIsRegional : !currentLawyer.isRegional;
      await this.commitWorkspaceMutation?.("updateLawyerRegionalStatus", { lawyerId, isRegional: nextIsRegional });
    },
    async toggleLawyerRegion(lawyerId, regionIdent) {
      await this.commitWorkspaceMutation?.("toggleLawyerRegion", { lawyerId, regionIdent });
    },
    async assignSubordinateLawyer(managerLawyerId, subordinateLawyerId) {
      if (!managerLawyerId || !subordinateLawyerId || managerLawyerId === subordinateLawyerId) {
        return;
      }
      const lawyers = getLawyersBoardStore(this).lawyers;
      const manager = lawyers.find((item) => item.id === managerLawyerId);
      const subordinate = lawyers.find((item) => item.id === subordinateLawyerId);
      if (!window.confirm(`Добавить юриста "${subordinate?.fullName || "юрист"}" в команду "${manager?.fullName || "региональный юрист"}"?`)) {
        return;
      }
      await this.commitWorkspaceMutation?.("assignSubordinateLawyer", { managerLawyerId, subordinateLawyerId });
    },
    async removeSubordinateLawyer(managerLawyerId, subordinateLawyerId) {
      const lawyers = getLawyersBoardStore(this).lawyers;
      const manager = lawyers.find((item) => item.id === managerLawyerId);
      const subordinate = lawyers.find((item) => item.id === subordinateLawyerId);
      if (!window.confirm(`Убрать юриста "${subordinate?.fullName || "юрист"}" из команды "${manager?.fullName || "региональный юрист"}"?`)) {
        return;
      }
      await this.commitWorkspaceMutation?.("removeSubordinateLawyer", { managerLawyerId, subordinateLawyerId });
    },
    async toggleSubordinateLawyer(managerLawyerId, subordinateLawyerId) {
      const managerLawyer = getLawyersBoardStore(this).lawyers.find((lawyer) => lawyer.id === managerLawyerId);
      const managerMap = lawyersSelectors.buildSubordinateManagerMap(getLawyersBoardStore(this).lawyers);
      if (managerMap[subordinateLawyerId] && managerMap[subordinateLawyerId] !== managerLawyerId) {
        return;
      }
      const isSelected = (managerLawyer?.subordinateIds || []).includes(subordinateLawyerId);
      if (isSelected) {
        await this.removeSubordinateLawyer(managerLawyerId, subordinateLawyerId);
        return;
      }
      await this.assignSubordinateLawyer(managerLawyerId, subordinateLawyerId);
    }
  };
}

const lawyersManagementController = {
  createLawyersManagementController
};

export { createLawyersManagementController, lawyersManagementController };
