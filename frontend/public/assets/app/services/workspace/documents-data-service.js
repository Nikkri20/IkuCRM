function createDocumentsDataService() {
  return {
    uploadClientDocument(snapshot, payload) {
      const clientId = String(payload?.clientId || "").trim();
      const temporaryDocumentId = String(payload?.temporaryDocumentId || "").trim();
      const uploadedFile = payload?.file;
      const nextDocument = {
        id: `${clientId}-document-${Date.now()}`,
        name: String(uploadedFile?.name || "document").trim(),
        category: String(payload?.category || "").trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
        sizeLabel: payload?.sizeLabel || "",
        sourceUrl: payload?.sourceUrl || "",
        file: uploadedFile
      };
      const directoryEntry = snapshot.clientDocumentDirectory?.[clientId] || { documents: [] };

      return {
        clientDocumentDirectory: {
          ...(snapshot.clientDocumentDirectory || {}),
          [clientId]: {
            ...directoryEntry,
            documents: [...(directoryEntry.documents || []), nextDocument]
          }
        },
        uploadedClientDocuments: {
          ...(snapshot.uploadedClientDocuments || {}),
          [clientId]: (snapshot.uploadedClientDocuments?.[clientId] || []).filter((item) => item.id !== temporaryDocumentId)
        }
      };
    },

    removeClientDocument(snapshot, payload) {
      const clientId = payload.clientId;
      const documentId = payload.documentId;

      if (payload.isUploaded) {
        return {
          uploadedClientDocuments: {
            ...(snapshot.uploadedClientDocuments || {}),
            [clientId]: (snapshot.uploadedClientDocuments?.[clientId] || []).filter((item) => item.id !== documentId)
          }
        };
      }

      const directoryEntry = snapshot.clientDocumentDirectory?.[clientId];
      if (!directoryEntry) {
        return {};
      }

      return {
        clientDocumentDirectory: {
          ...(snapshot.clientDocumentDirectory || {}),
          [clientId]: {
            ...directoryEntry,
            documents: (directoryEntry.documents || []).filter((item) => item.id !== documentId)
          }
        }
      };
    },

    uploadRegionDocument(snapshot, payload) {
      const regionIdent = String(payload?.regionIdent || "").trim();
      const temporaryDocumentId = String(payload?.temporaryDocumentId || "").trim();
      const uploadedFile = payload?.file;
      const directoryEntry = snapshot.regionDocumentDirectory?.[regionIdent] || {
        regionName: "",
        documents: []
      };
      const nextDocument = {
        id: `${regionIdent}-document-${Date.now()}`,
        name: String(uploadedFile?.name || "document").trim(),
        category: String(payload?.category || "").trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
        sizeLabel: payload?.sizeLabel || "",
        sourceUrl: payload?.sourceUrl || "",
        file: uploadedFile
      };

      return {
        regionDocumentDirectory: {
          ...(snapshot.regionDocumentDirectory || {}),
          [regionIdent]: {
            ...directoryEntry,
            documents: [...(directoryEntry.documents || []), nextDocument]
          }
        },
        uploadedRegionDocuments: {
          ...(snapshot.uploadedRegionDocuments || {}),
          [regionIdent]: (snapshot.uploadedRegionDocuments?.[regionIdent] || []).filter((item) => item.id !== temporaryDocumentId)
        }
      };
    },

    removeRegionDocument(snapshot, payload) {
      const regionIdent = payload.regionIdent;
      const documentId = payload.documentId;

      if (payload.isUploaded) {
        return {
          uploadedRegionDocuments: {
            ...(snapshot.uploadedRegionDocuments || {}),
            [regionIdent]: (snapshot.uploadedRegionDocuments?.[regionIdent] || []).filter((item) => item.id !== documentId)
          }
        };
      }

      const directoryEntry = snapshot.regionDocumentDirectory?.[regionIdent];
      if (!directoryEntry) {
        return {};
      }

      return {
        regionDocumentDirectory: {
          ...(snapshot.regionDocumentDirectory || {}),
          [regionIdent]: {
            ...directoryEntry,
            documents: (directoryEntry.documents || []).filter((item) => item.id !== documentId)
          }
        }
      };
    }
  };
}

const workspaceDocumentsDataService = {
  createDocumentsDataService
};

export { createDocumentsDataService, workspaceDocumentsDataService };
