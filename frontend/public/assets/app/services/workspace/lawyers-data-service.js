import {
  appendActivityLog,
  createActivityEntry,
  setClientLawyer,
  trimValue
} from "./workspace-data-service-shared.js";

function getLawyerById(snapshot, lawyerId) {
  return (Array.isArray(snapshot?.lawyers) ? snapshot.lawyers : []).find((lawyer) => lawyer?.id === lawyerId) || null;
}

function getClientById(snapshot, clientId) {
  return (Array.isArray(snapshot?.clients) ? snapshot.clients : []).find((client) => client?.id === clientId) || null;
}

function getRegionName(snapshot, regionIdent) {
  const regionItems = Array.isArray(snapshot?.regionCatalog) ? snapshot.regionCatalog : [];
  return trimValue(regionItems.find((region) => region?.ident === regionIdent)?.name)
    || trimValue(snapshot?.regionCourtDirectory?.[regionIdent]?.regionName)
    || trimValue(regionIdent);
}

function buildLawyerActivityEntry(snapshot, payload) {
  const sourcePayload = payload && typeof payload === "object" ? payload : {};
  const relatedLawyerIds = [...new Set(
    (Array.isArray(sourcePayload.relatedLawyerIds) ? sourcePayload.relatedLawyerIds : [])
      .map((lawyerId) => trimValue(lawyerId))
      .filter(Boolean)
  )];

  return createActivityEntry(snapshot, {
    ...sourcePayload,
    targetLawyerId: trimValue(sourcePayload.targetLawyerId) || relatedLawyerIds[0] || "",
    relatedLawyerIds
  });
}

function createLawyersDataService() {
  return {
    createLawyer(snapshot, payload) {
      const nextLawyerId = payload.lawyerId || `lawyer-${Date.now()}`;
      const draft = payload.draft || {};
      const nextLawyerName = trimValue(draft.fullName) || "Новый юрист";
      const nextIsRegional = Boolean(draft.isRegional);

      return {
        lawyers: [
          {
            id: nextLawyerId,
            fullName: nextLawyerName,
            email: trimValue(draft.email),
            avatarUrl: payload.avatarUrl || "",
            invitePending: true,
            isRegional: nextIsRegional,
            regionIdents: nextIsRegional ? [...(draft.regionIdents || [])] : [],
            subordinateIds: []
          },
          ...(Array.isArray(snapshot.lawyers) ? snapshot.lawyers : [])
        ],
        activityLog: appendActivityLog(snapshot?.activityLog, buildLawyerActivityEntry(snapshot, {
          kind: "lawyer_created",
          summary: `Добавил юриста «${nextLawyerName}»`,
          details: nextIsRegional
            ? `Пригласил регионального юриста ${nextLawyerName}.`
            : `Пригласил юриста ${nextLawyerName}.`,
          relatedLawyerIds: [nextLawyerId],
          targetLawyerId: nextLawyerId
        })),
        createdLawyerId: nextLawyerId,
        isLawyersBoardOrderDirty: true
      };
    },

    deleteLawyer(snapshot, payload) {
      const lawyerId = payload.lawyerId;
      const lawyer = getLawyerById(snapshot, lawyerId);
      const nextProfileDirectory = { ...(snapshot.clientProfileDirectory || {}) };

      Object.keys(nextProfileDirectory).forEach((clientId) => {
        if (nextProfileDirectory[clientId]?.lawyerId === lawyerId) {
          nextProfileDirectory[clientId] = {
            ...nextProfileDirectory[clientId],
            lawyerId: ""
          };
        }
      });

      return {
        clientProfileDirectory: nextProfileDirectory,
        activityLog: appendActivityLog(snapshot?.activityLog, lawyer ? buildLawyerActivityEntry(snapshot, {
          kind: "lawyer_deleted",
          summary: `Удалил юриста «${lawyer.fullName}»`,
          details: `Удалил юриста ${lawyer.fullName} из команды.`,
          relatedLawyerIds: [lawyerId],
          targetLawyerId: lawyerId
        }) : null),
        lawyers: (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : [])
          .filter((item) => item.id !== lawyerId)
          .map((item) => ({
            ...item,
            subordinateIds: (item.subordinateIds || []).filter((subordinateId) => subordinateId !== lawyerId)
          }))
      };
    },

    updateLawyerRegionalStatus(snapshot, payload) {
      const lawyerId = payload.lawyerId;
      const nextIsRegional = Boolean(payload.isRegional);
      const lawyer = getLawyerById(snapshot, lawyerId);
      const nextLawyers = (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : []).map((lawyerItem) => {
        const subordinateIds = nextIsRegional
          ? (lawyerItem.subordinateIds || []).filter((subordinateId) => subordinateId !== lawyerId)
          : (lawyerItem.subordinateIds || []);

        if (lawyerItem.id !== lawyerId) {
          return {
            ...lawyerItem,
            subordinateIds
          };
        }

        return {
          ...lawyerItem,
          subordinateIds: nextIsRegional ? subordinateIds : [],
          isRegional: nextIsRegional,
          regionIdents: nextIsRegional ? lawyerItem.regionIdents : []
        };
      });

      if (nextIsRegional) {
        return {
          lawyers: nextLawyers,
          activityLog: appendActivityLog(snapshot?.activityLog, lawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "lawyer_regional_enabled",
            summary: `Выдал права регионального юриста «${lawyer.fullName}»`,
            details: `Юрист ${lawyer.fullName} теперь может вести регионы и команду.`,
            relatedLawyerIds: [lawyerId],
            targetLawyerId: lawyerId
          }) : null),
          isLawyersBoardOrderDirty: true
        };
      }

      const nextProfileDirectory = { ...(snapshot.clientProfileDirectory || {}) };
      Object.keys(nextProfileDirectory).forEach((clientId) => {
        if (nextProfileDirectory[clientId]?.lawyerId === lawyerId) {
          nextProfileDirectory[clientId] = {
            ...nextProfileDirectory[clientId],
            lawyerId: ""
          };
        }
      });

      return {
        lawyers: nextLawyers,
        clientProfileDirectory: nextProfileDirectory,
        activityLog: appendActivityLog(snapshot?.activityLog, lawyer ? buildLawyerActivityEntry(snapshot, {
          kind: "lawyer_regional_disabled",
          summary: `Снял права регионального юриста у «${lawyer.fullName}»`,
          details: `Юрист ${lawyer.fullName} переведен в обычный режим работы.`,
          relatedLawyerIds: [lawyerId],
          targetLawyerId: lawyerId
        }) : null),
        isLawyersBoardOrderDirty: true
      };
    },

    toggleLawyerRegion(snapshot, payload) {
      const lawyerId = payload.lawyerId;
      const regionIdent = payload.regionIdent;
      const lawyer = getLawyerById(snapshot, lawyerId);
      const hadRegion = Boolean(lawyer?.isRegional && Array.isArray(lawyer?.regionIdents) && lawyer.regionIdents.includes(regionIdent));
      const regionName = getRegionName(snapshot, regionIdent);

      return {
        lawyers: (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : []).map((lawyerItem) => {
          if (lawyerItem.id !== lawyerId || !lawyerItem.isRegional) {
            return lawyerItem;
          }

          const regionIdents = lawyerItem.regionIdents || [];
          const nextRegions = regionIdents.includes(regionIdent)
            ? regionIdents.filter((item) => item !== regionIdent)
            : [...regionIdents, regionIdent];

          return {
            ...lawyerItem,
            regionIdents: nextRegions
          };
        }),
        activityLog: appendActivityLog(snapshot?.activityLog, lawyer ? buildLawyerActivityEntry(snapshot, {
          kind: hadRegion ? "lawyer_region_removed" : "lawyer_region_added",
          summary: hadRegion
            ? `Снял регион «${regionName}»`
            : `Добавил регион «${regionName}»`,
          details: hadRegion
            ? `Убрал регион ${regionName} из зоны ответственности ${lawyer.fullName}.`
            : `Добавил регион ${regionName} в зону ответственности ${lawyer.fullName}.`,
          relatedLawyerIds: [lawyerId],
          targetLawyerId: lawyerId
        }) : null)
      };
    },

    assignSubordinateLawyer(snapshot, payload) {
      const managerLawyerId = payload.managerLawyerId;
      const subordinateLawyerId = payload.subordinateLawyerId;
      const managerLawyer = getLawyerById(snapshot, managerLawyerId);
      const subordinateLawyer = getLawyerById(snapshot, subordinateLawyerId);

      return {
        lawyers: (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : []).map((lawyer) => {
          const filteredSubordinates = (lawyer.subordinateIds || []).filter((id) => id !== subordinateLawyerId);

          if (lawyer.id !== managerLawyerId) {
            return {
              ...lawyer,
              subordinateIds: filteredSubordinates
            };
          }

          return {
            ...lawyer,
            subordinateIds: [...filteredSubordinates, subordinateLawyerId]
          };
        }),
        activityLog: appendActivityLog(snapshot?.activityLog, [
          managerLawyer && subordinateLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "subordinate_added",
            summary: `Добавил в команду «${subordinateLawyer.fullName}»`,
            details: `${managerLawyer.fullName} теперь курирует юриста ${subordinateLawyer.fullName}.`,
            relatedLawyerIds: [managerLawyerId],
            targetLawyerId: managerLawyerId
          }) : null,
          managerLawyer && subordinateLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "manager_assigned",
            summary: `Назначен в команду «${managerLawyer.fullName}»`,
            details: `${subordinateLawyer.fullName} теперь работает в команде ${managerLawyer.fullName}.`,
            relatedLawyerIds: [subordinateLawyerId],
            targetLawyerId: subordinateLawyerId
          }) : null
        ])
      };
    },

    removeSubordinateLawyer(snapshot, payload) {
      const managerLawyerId = payload.managerLawyerId;
      const subordinateLawyerId = payload.subordinateLawyerId;
      const managerLawyer = getLawyerById(snapshot, managerLawyerId);
      const subordinateLawyer = getLawyerById(snapshot, subordinateLawyerId);

      return {
        lawyers: (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : []).map((lawyer) => {
          if (lawyer.id !== managerLawyerId) {
            return lawyer;
          }

          return {
            ...lawyer,
            subordinateIds: (lawyer.subordinateIds || []).filter((id) => id !== subordinateLawyerId)
          };
        }),
        activityLog: appendActivityLog(snapshot?.activityLog, [
          managerLawyer && subordinateLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "subordinate_removed",
            summary: `Убрал из команды «${subordinateLawyer.fullName}»`,
            details: `${managerLawyer.fullName} больше не курирует юриста ${subordinateLawyer.fullName}.`,
            relatedLawyerIds: [managerLawyerId],
            targetLawyerId: managerLawyerId
          }) : null,
          managerLawyer && subordinateLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "manager_removed",
            summary: `Снят с команды «${managerLawyer.fullName}»`,
            details: `${subordinateLawyer.fullName} больше не закреплен за ${managerLawyer.fullName}.`,
            relatedLawyerIds: [subordinateLawyerId],
            targetLawyerId: subordinateLawyerId
          }) : null
        ])
      };
    },

    issueLawyerAccount(snapshot, payload) {
      const lawyerId = trimValue(payload?.lawyerId);
      const lawyer = getLawyerById(snapshot, lawyerId);
      if (!lawyerId || !lawyer) {
        return {};
      }

      return {
        lawyers: (Array.isArray(snapshot.lawyers) ? snapshot.lawyers : []).map((lawyerItem) =>
          lawyerItem.id === lawyerId ? { ...lawyerItem, invitePending: false } : lawyerItem
        ),
        activityLog: appendActivityLog(snapshot?.activityLog, buildLawyerActivityEntry(snapshot, {
          kind: "lawyer_account_issued",
          summary: `Выдал аккаунт юристу «${lawyer.fullName}»`,
          details: `Создал учётные данные для ${lawyer.fullName}. Письмо отправлено на ${lawyer.email}.`,
          relatedLawyerIds: [lawyerId],
          targetLawyerId: lawyerId
        }))
      };
    },

    updateClientLawyer(snapshot, payload) {
      const clientId = trimValue(payload?.clientId);
      const nextLawyerId = trimValue(payload?.lawyerId);
      const previousLawyerId = trimValue(snapshot?.clientProfileDirectory?.[clientId]?.lawyerId);
      if (!clientId || previousLawyerId === nextLawyerId) {
        return {};
      }

      const client = getClientById(snapshot, clientId);
      const clientName = trimValue(client?.fullName) || "клиента без имени";
      const previousLawyer = getLawyerById(snapshot, previousLawyerId);
      const nextLawyer = getLawyerById(snapshot, nextLawyerId);

      return {
        clientProfileDirectory: setClientLawyer(
          snapshot.clientProfileDirectory || {},
          clientId,
          nextLawyerId || ""
        ),
        activityLog: appendActivityLog(snapshot?.activityLog, [
          previousLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "client_unassigned",
            summary: `Снял клиента «${clientName}»`,
            details: `Клиент ${clientName} больше не закреплен за ${previousLawyer.fullName}.`,
            targetClientId: clientId,
            relatedLawyerIds: [previousLawyerId],
            targetLawyerId: previousLawyerId
          }) : null,
          nextLawyer ? buildLawyerActivityEntry(snapshot, {
            kind: "client_assigned",
            summary: `Назначил клиента «${clientName}»`,
            details: `Клиент ${clientName} закреплен за ${nextLawyer.fullName}.`,
            targetClientId: clientId,
            relatedLawyerIds: [nextLawyerId],
            targetLawyerId: nextLawyerId
          }) : null
        ])
      };
    }
  };
}

const workspaceLawyersDataService = {
  createLawyersDataService
};

export { createLawyersDataService, workspaceLawyersDataService };
