import {
  buildClientProfileDirectoryEntry,
  cloneItems,
  trimValue
} from "./workspace-data-service-shared.js";

function createClientsDataService() {
  return {
    createClient(snapshot, payload) {
      const nextId = payload.clientId || `client-${String(Date.now())}`;
      const createdAt = payload.createdAt || new Date().toISOString().slice(0, 10);
      const draft = payload.draft || {};
      const nextClient = {
        id: nextId,
        fullName: trimValue(draft.fullName),
        phone: trimValue(draft.phone),
        email: trimValue(draft.email),
        regionName: trimValue(draft.regionName),
        regionIdent: trimValue(draft.regionIdent),
        city: trimValue(draft.city),
        createdAt,
        statusKey: trimValue(draft.statusKey || "newDeal") || "newDeal"
      };

      return {
        clients: [nextClient, ...(Array.isArray(snapshot.clients) ? snapshot.clients : [])],
        clientProfileDirectory: {
          ...(snapshot.clientProfileDirectory || {}),
          [nextId]: buildClientProfileDirectoryEntry(snapshot.clientProfileDirectory?.[nextId], {
            avatarUrl: payload.avatarUrl,
            telegram: draft.telegram,
            vk: draft.vk,
            lawyerId: draft.lawyerId
          })
        },
        uploadedClientDocuments: {
          ...(snapshot.uploadedClientDocuments || {}),
          [nextId]: cloneItems(payload.documents)
        },
        createdClientId: nextId
      };
    },

    updateClientProfile(snapshot, payload) {
      const clientId = payload.clientId;
      const draft = payload.draft || {};

      return {
        clients: (Array.isArray(snapshot.clients) ? snapshot.clients : []).map((client) => {
          if (client.id !== clientId) {
            return client;
          }

          return {
            ...client,
            fullName: trimValue(draft.fullName) || client.fullName,
            phone: trimValue(draft.phone) || client.phone,
            email: trimValue(draft.email) || client.email,
            regionName: trimValue(draft.regionName) || client.regionName,
            regionIdent: trimValue(draft.regionIdent) || client.regionIdent,
            city: trimValue(draft.city) || client.city,
            statusKey: trimValue(draft.statusKey || "newDeal") || "newDeal"
          };
        }),
        clientProfileDirectory: {
          ...(snapshot.clientProfileDirectory || {}),
          [clientId]: buildClientProfileDirectoryEntry(snapshot.clientProfileDirectory?.[clientId], {
            avatarUrl: payload.avatarUrl,
            telegram: draft.telegram,
            vk: draft.vk,
            lawyerId: snapshot.clientProfileDirectory?.[clientId]?.lawyerId || ""
          })
        }
      };
    },

    deleteClient(snapshot, payload) {
      const clientId = payload.clientId;
      const nextProfileDirectory = { ...(snapshot.clientProfileDirectory || {}) };
      const nextClientDocumentDirectory = { ...(snapshot.clientDocumentDirectory || {}) };
      const nextUploadedClientDocuments = { ...(snapshot.uploadedClientDocuments || {}) };

      delete nextProfileDirectory[clientId];
      delete nextClientDocumentDirectory[clientId];
      delete nextUploadedClientDocuments[clientId];

      return {
        clients: (Array.isArray(snapshot.clients) ? snapshot.clients : []).filter((client) => client.id !== clientId),
        clientProfileDirectory: nextProfileDirectory,
        clientDocumentDirectory: nextClientDocumentDirectory,
        uploadedClientDocuments: nextUploadedClientDocuments,
        tasks: (Array.isArray(snapshot.tasks) ? snapshot.tasks : []).filter((taskItem) => taskItem.clientId !== clientId)
      };
    },

    discardPendingNewCourts(snapshot) {
      let hasChanges = false;
      const nextDirectory = {};

      Object.entries(snapshot.regionCourtDirectory || {}).forEach(([regionIdent, entry]) => {
        const courts = Array.isArray(entry?.courts) ? entry.courts : [];
        const nextCourts = courts.filter((court) => !court?.isPendingCreate);

        if (nextCourts.length !== courts.length) {
          hasChanges = true;
        }

        nextDirectory[regionIdent] = {
          ...entry,
          courts: nextCourts
        };
      });

      return hasChanges
        ? { regionCourtDirectory: nextDirectory }
        : {};
    },

    removePendingCourt(snapshot, payload) {
      const courtId = payload.courtId;
      let removedPendingCourt = false;
      const nextDirectory = {};

      Object.entries(snapshot.regionCourtDirectory || {}).forEach(([regionIdent, entry]) => {
        const courts = Array.isArray(entry?.courts) ? entry.courts : [];
        const hasPendingCourt = courts.some((court) => court.id === courtId && court.isPendingCreate);

        if (hasPendingCourt) {
          removedPendingCourt = true;
        }

        nextDirectory[regionIdent] = {
          ...entry,
          courts: hasPendingCourt ? courts.filter((court) => court.id !== courtId) : courts
        };
      });

      return {
        regionCourtDirectory: removedPendingCourt ? nextDirectory : snapshot.regionCourtDirectory,
        removedPendingCourt
      };
    },

    saveRegionCourt(snapshot, payload) {
      const regionIdent = payload.regionIdent;
      const courtId = payload.courtId;
      const directoryEntry = snapshot.regionCourtDirectory?.[regionIdent];

      if (!directoryEntry || !Array.isArray(directoryEntry.courts)) {
        return {};
      }

      return {
        regionCourtDirectory: {
          ...(snapshot.regionCourtDirectory || {}),
          [regionIdent]: {
            ...directoryEntry,
            courts: directoryEntry.courts.map((court) => {
              if (court.id !== courtId) {
                return court;
              }

              return {
                ...court,
                name: trimValue(payload.name) || court.name,
                address: trimValue(payload.address),
                note: trimValue(payload.note),
                isPendingCreate: false
              };
            })
          }
        }
      };
    },

    deleteRegionCourt(snapshot, payload) {
      const regionIdent = payload.regionIdent;
      const courtId = payload.courtId;
      const directoryEntry = snapshot.regionCourtDirectory?.[regionIdent];

      if (!directoryEntry || !Array.isArray(directoryEntry.courts)) {
        return {};
      }

      return {
        regionCourtDirectory: {
          ...(snapshot.regionCourtDirectory || {}),
          [regionIdent]: {
            ...directoryEntry,
            courts: directoryEntry.courts.filter((court) => court.id !== courtId)
          }
        }
      };
    },

    addRegionCourt(snapshot, payload) {
      const regionIdent = payload.regionIdent;
      const nextCourtId = payload.courtId || `court-${regionIdent}-${Date.now()}`;
      const directoryEntry = snapshot.regionCourtDirectory?.[regionIdent] || {
        regionName: payload.regionName || payload.newRegionLabel || "",
        courts: []
      };

      return {
        regionCourtDirectory: {
          ...(snapshot.regionCourtDirectory || {}),
          [regionIdent]: {
            ...directoryEntry,
            regionName: directoryEntry.regionName || payload.regionName || payload.newRegionLabel || "",
            courts: [
              ...(directoryEntry.courts || []),
              {
                id: nextCourtId,
                name: payload.newCourtLabel || "",
                address: "",
                note: "",
                sourceUrl: "",
                isPendingCreate: true
              }
            ]
          }
        },
        createdCourtId: nextCourtId
      };
    }
  };
}

const workspaceClientsDataService = {
  createClientsDataService
};

export { createClientsDataService, workspaceClientsDataService };
