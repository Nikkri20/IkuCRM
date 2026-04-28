import { INSPECTOR_TEXT, confirmRegionInspectorRemoval } from "./clients-inspector-utils.js";
import { getClientProfileStore, getDocumentsStateOwner, getDocumentsStore } from "./clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";

function createClientsClientDocumentsController(dependencies) {
  const { documentsShared } = dependencies;

  return {
    openClientDocumentsPicker(clientId) {
      const documentsStore = getDocumentsStore(this);
      if (!clientId || (documentsStore.clientDocumentUploadProgress[clientId] || 0) > 0) {
        return;
      }

      syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingClientDocumentClientId", clientId);
      this.$refs.clientDocumentsInput?.click();
    },

    handleClientDocumentsSelected(event) {
      const documentsStore = getDocumentsStore(this);
      const clientProfileStore = getClientProfileStore(this);
      const targetClientId = documentsStore.pendingClientDocumentClientId || clientProfileStore.selectedClientId;
      const files = Array.from(event?.target?.files || []);

      if (!targetClientId || !files.length) {
        syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingClientDocumentClientId", null);
        if (event?.target) {
          event.target.value = "";
        }
        return;
      }

      const existingDocuments = [
        ...(documentsStore.clientDocumentDirectory[targetClientId]?.documents || []),
        ...(documentsStore.uploadedClientDocuments[targetClientId] || [])
      ];
      const availableSlots = Math.max(0, documentsStore.maxClientDocuments - existingDocuments.length);
      const acceptedFiles = files.slice(0, availableSlots);

      if (!acceptedFiles.length) {
        if (event?.target) {
          event.target.value = "";
        }
        syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingClientDocumentClientId", null);
        return;
      }

      const uploadedDocuments = documentsShared.buildUploadedDocuments("client-upload", targetClientId, acceptedFiles);
      this.startClientDocumentUpload(targetClientId, uploadedDocuments);

      if (event?.target) {
        event.target.value = "";
      }

      syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingClientDocumentClientId", null);
    },

    startClientDocumentUpload(clientId, uploadedDocuments) {
      documentsShared.startDocumentUpload(getDocumentsStateOwner(this), {
        targetId: clientId,
        uploadedDocuments,
        uploadedKey: "uploadedClientDocuments",
        progressKey: "clientDocumentUploadProgress",
        timersKey: "clientDocumentUploadTimers",
        persistMethodName: "uploadClientDocument",
        buildPersistPayload(uploadedDocument) {
          return {
            clientId,
            file: uploadedDocument.file,
            category: uploadedDocument.category,
            temporaryDocumentId: uploadedDocument.id,
            sizeLabel: uploadedDocument.sizeLabel
          };
        }
      });
    },

    downloadClientDocument(documentItem, clientName) {
      documentsShared.downloadDocument(documentItem, [
        `Документ: ${documentItem?.name || INSPECTOR_TEXT.untitledDocument}`,
        `Клиент: ${clientName || INSPECTOR_TEXT.unknownRegion}`,
        `Тип: ${documentItem?.category || INSPECTOR_TEXT.genericFileType}`,
        `Дата: ${documentItem?.updatedAt || INSPECTOR_TEXT.unknownDate}`
      ]);
    },

    async removeClientDocument(clientId, documentItem) {
      if (!clientId || !documentItem || documentItem.isUploading) {
        return;
      }

      const documentsStore = getDocumentsStore(this);
      const isTemporaryUpload = (documentsStore.uploadedClientDocuments?.[clientId] || [])
        .some((item) => item.id === documentItem.id);
      const documentName = documentItem.name || INSPECTOR_TEXT.fallbackFileLabel;
      if (!confirmRegionInspectorRemoval("файл", documentName, INSPECTOR_TEXT.fallbackFileLabel)) {
        return;
      }

      await this.commitWorkspaceMutation?.("removeClientDocument", {
        clientId,
        documentId: documentItem.id,
        isUploaded: isTemporaryUpload
      });
    }
  };
}

const clientsClientDocumentsController = {
  createClientsClientDocumentsController
};

export { clientsClientDocumentsController, createClientsClientDocumentsController };
