import { INSPECTOR_CONFIG, INSPECTOR_TEXT } from "./clients-inspector-utils.js";

function formatDocumentSize(sizeInBytes) {
  if (sizeInBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeInBytes / 1024))} КБ`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function buildUploadedDocuments(prefix, targetId, files) {
  return files.map((file, index) => ({
    id: `${prefix}-${targetId}-${Date.now()}-${index}`,
    name: file.name,
    category: INSPECTOR_TEXT.localFileCategory,
    updatedAt: new Date().toISOString().slice(0, 10),
    sizeLabel: formatDocumentSize(file.size || 0),
    file,
    isUploading: true,
    isUploadComplete: false,
    uploadProgress: 0
  }));
}

function updateBucket(component, bucketKey, targetId, value) {
  const nextBucket = {
    ...component[bucketKey],
    [targetId]: value
  };

  component[bucketKey] = nextBucket;

  if (
    component.documentsStore
    && Object.prototype.hasOwnProperty.call(component.documentsStore, bucketKey)
  ) {
    component.documentsStore[bucketKey] = nextBucket;
  }
}

function updateBucketItems(component, bucketKey, targetId, updater) {
  const currentItems = component[bucketKey]?.[targetId] || [];
  updateBucket(component, bucketKey, targetId, updater(currentItems));
}

function clearUploadTimer(component, timersKey, targetId) {
  const activeTimer = component[timersKey]?.[targetId];
  if (activeTimer) {
    window.clearInterval(activeTimer);
  }
}

async function persistUploadedDocuments(component, options) {
  const {
    targetId,
    uploadedDocuments,
    uploadedKey,
    progressKey,
    persistMethodName,
    buildPersistPayload
  } = options;

  if (!persistMethodName || typeof component.commitWorkspaceMutation !== "function") {
    return true;
  }

  try {
    for (const uploadedDocument of uploadedDocuments) {
      const persistPayload = buildPersistPayload?.(uploadedDocument, targetId);
      if (!persistPayload) {
        continue;
      }

      await component.commitWorkspaceMutation(persistMethodName, persistPayload);
    }

    return true;
  } catch (_error) {
    updateBucketItems(component, uploadedKey, targetId, (currentItems) =>
      currentItems.map((item) => {
        if (!uploadedDocuments.some((uploadedDocument) => uploadedDocument.id === item.id)) {
          return item;
        }

        return {
          ...item,
          isUploading: false,
          isUploadComplete: false,
          uploadProgress: 0
        };
      })
    );
    updateBucket(component, progressKey, targetId, 0);
    return false;
  }
}

function startDocumentUpload(component, options) {
  const {
    targetId,
    uploadedDocuments,
    uploadedKey,
    progressKey,
    timersKey
  } = options;

  if (!targetId || !uploadedDocuments.length) {
    return;
  }

  clearUploadTimer(component, timersKey, targetId);
  updateBucket(component, progressKey, targetId, 0);
  updateBucketItems(component, uploadedKey, targetId, (currentItems) => [...currentItems, ...uploadedDocuments]);

  const uploadedDocumentIds = uploadedDocuments.map((item) => item.id);

  const timerId = window.setInterval(async () => {
    const currentProgress = component[progressKey]?.[targetId] || 0;
    const nextProgress = Math.min(100, currentProgress + INSPECTOR_CONFIG.documentUploadProgressStep);

    updateBucket(component, progressKey, targetId, nextProgress);
    updateBucketItems(component, uploadedKey, targetId, (currentItems) =>
      currentItems.map((item) => {
        if (!uploadedDocumentIds.includes(item.id)) {
          return item;
        }

        return {
          ...item,
          uploadProgress: nextProgress,
          isUploading: nextProgress < 100,
          isUploadComplete: false
        };
      })
    );

    if (nextProgress < 100) {
      return;
    }

    window.clearInterval(timerId);
    updateBucket(component, timersKey, targetId, null);

    updateBucketItems(component, uploadedKey, targetId, (currentItems) =>
      currentItems.map((item) => {
        if (!uploadedDocumentIds.includes(item.id)) {
          return item;
        }

        return {
          ...item,
          isUploading: false,
          isUploadComplete: true,
          uploadProgress: 100
        };
      })
    );

    const didPersist = await persistUploadedDocuments(component, options);
    if (!didPersist) {
      return;
    }

    window.setTimeout(() => {
      updateBucketItems(component, uploadedKey, targetId, (currentItems) =>
        currentItems.map((item) => {
          if (!uploadedDocumentIds.includes(item.id)) {
            return item;
          }

          return {
            ...item,
            isUploadComplete: false,
            uploadProgress: 100
          };
        })
      );

      updateBucket(component, progressKey, targetId, 0);
    }, INSPECTOR_CONFIG.documentUploadCompleteStateMs);
  }, INSPECTOR_CONFIG.documentUploadTickMs);

  updateBucket(component, timersKey, targetId, timerId);
}

function downloadDocument(documentItem, lines) {
  if (!documentItem || documentItem.isUploading) {
    return;
  }

  if (documentItem.sourceUrl) {
    const link = document.createElement("a");
    link.href = documentItem.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.download = documentItem.name || "document";
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  if (documentItem.file instanceof File) {
    const fileUrl = URL.createObjectURL(documentItem.file);
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = documentItem.file.name || documentItem.name || "document";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    return;
  }

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const originalName = String(documentItem?.name || "document").trim();
  const safeName = originalName.replace(/[\\/:*?"<>|]/g, "_") || "document";
  const hasExtension = /\.[^.]+$/.test(safeName);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = hasExtension ? safeName : `${safeName}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

const documentsShared = {
  INSPECTOR_CONFIG,
  INSPECTOR_TEXT,
  buildUploadedDocuments,
  downloadDocument,
  formatDocumentSize,
  startDocumentUpload,
  updateBucket,
  updateBucketItems
};

export {
  buildUploadedDocuments,
  documentsShared,
  downloadDocument,
  formatDocumentSize,
  startDocumentUpload,
  updateBucket,
  updateBucketItems
};
