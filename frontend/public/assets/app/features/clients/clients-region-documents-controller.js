import {
  INSPECTOR_TEXT,
  confirmRegionInspectorRemoval,
  scheduleRegionInspectorTitleCleanup
} from "./clients-inspector-utils.js";
import { getClientsListStore, getDocumentsStateOwner, getDocumentsStore } from "./clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";

function createClientsRegionDocumentsController(dependencies) {
  const { documentsShared } = dependencies;

  return {
    openRegionDocumentsPicker(regionIdent) {
      const documentsStore = getDocumentsStore(this);
      if (regionIdent === "all" || (documentsStore.regionDocumentUploadProgress[regionIdent] || 0) > 0) {
        return;
      }

      syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingDocumentRegionIdent", regionIdent);
      this.$refs.regionDocumentsInput?.click();
    },

    handleRegionDocumentsSelected(event) {
      const documentsStore = getDocumentsStore(this);
      const clientsListStore = getClientsListStore(this);
      const targetRegionIdent = documentsStore.pendingDocumentRegionIdent || clientsListStore.selectedRegionIdent;
      const files = Array.from(event?.target?.files || []);

      if (!targetRegionIdent || targetRegionIdent === "all" || !files.length) {
        syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingDocumentRegionIdent", null);
        if (event?.target) {
          event.target.value = "";
        }
        return;
      }

      const existingDocuments = [
        ...(documentsStore.regionDocumentDirectory[targetRegionIdent]?.documents || []),
        ...(documentsStore.uploadedRegionDocuments[targetRegionIdent] || [])
      ];
      const availableSlots = Math.max(0, documentsStore.maxRegionDocuments - existingDocuments.length);
      const acceptedFiles = files.slice(0, availableSlots);

      if (!acceptedFiles.length) {
        if (event?.target) {
          event.target.value = "";
        }
        syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingDocumentRegionIdent", null);
        scheduleRegionInspectorTitleCleanup(this);
        return;
      }

      const uploadedDocuments = documentsShared.buildUploadedDocuments("upload", targetRegionIdent, acceptedFiles);
      this.startRegionDocumentUpload(targetRegionIdent, uploadedDocuments);

      if (event?.target) {
        event.target.value = "";
      }

      syncStateSliceValue(documentsStore, getDocumentsStateOwner(this), "pendingDocumentRegionIdent", null);
      scheduleRegionInspectorTitleCleanup(this);
    },

    startRegionDocumentUpload(regionIdent, uploadedDocuments) {
      documentsShared.startDocumentUpload(getDocumentsStateOwner(this), {
        targetId: regionIdent,
        uploadedDocuments,
        uploadedKey: "uploadedRegionDocuments",
        progressKey: "regionDocumentUploadProgress",
        timersKey: "regionDocumentUploadTimers",
        persistMethodName: "uploadRegionDocument",
        buildPersistPayload(uploadedDocument) {
          return {
            regionIdent,
            file: uploadedDocument.file,
            category: uploadedDocument.category,
            temporaryDocumentId: uploadedDocument.id,
            sizeLabel: uploadedDocument.sizeLabel
          };
        }
      });
    },

    downloadRegionDocument(documentItem, regionName) {
      documentsShared.downloadDocument(documentItem, [
        `Документ: ${documentItem?.name || INSPECTOR_TEXT.untitledDocument}`,
        `Регион: ${regionName || this.selectedRegionOption?.name || INSPECTOR_TEXT.unknownRegion}`,
        `Тип: ${documentItem?.category || INSPECTOR_TEXT.genericFileType}`,
        `Дата: ${documentItem?.updatedAt || INSPECTOR_TEXT.unknownDate}`
      ]);
    },

    async removeRegionDocument(regionIdent, documentItem) {
      if (!regionIdent || !documentItem || documentItem.isUploading) {
        return;
      }

      const documentsStore = getDocumentsStore(this);
      const isTemporaryUpload = (documentsStore.uploadedRegionDocuments?.[regionIdent] || [])
        .some((item) => item.id === documentItem.id);
      const documentName = documentItem.name || INSPECTOR_TEXT.fallbackFileLabel;
      if (!confirmRegionInspectorRemoval("файл", documentName, INSPECTOR_TEXT.fallbackFileLabel)) {
        return;
      }

      await this.commitWorkspaceMutation?.("removeRegionDocument", {
        regionIdent,
        documentId: documentItem.id,
        isUploaded: isTemporaryUpload
      });
      scheduleRegionInspectorTitleCleanup(this);
    }
  };
}

const clientsRegionDocumentsController = {
  createClientsRegionDocumentsController
};

export { clientsRegionDocumentsController, createClientsRegionDocumentsController };
