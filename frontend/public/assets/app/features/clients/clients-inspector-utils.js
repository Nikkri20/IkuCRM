const INSPECTOR_CONFIG = Object.freeze({
  maxRegionDocuments: 10,
  documentUploadProgressStep: 8,
  documentUploadTickMs: 55,
  documentUploadCompleteStateMs: 180,
  documentUploadResetMs: 420
});

const INSPECTOR_TEXT = Object.freeze({
  fallbackClientLabel: "клиент",
  fallbackFileLabel: "этот файл",
  fallbackCourtLabel: "этот суд",
  genericFileType: "Файл",
  localFileCategory: "Локальный файл",
  newCourtLabel: "Новый суд",
  newRegionLabel: "Новый регион",
  unknownDate: "Не указана",
  unknownRegion: "Не указан",
  untitledDocument: "Без названия"
});

function resolveInspectorRoot(root) {
  if (root?.querySelectorAll) {
    return root;
  }

  return document;
}

function stripRegionInspectorTitles(root) {
  return resolveInspectorRoot(root);
}

function scheduleRegionInspectorTitleCleanup(component) {
  return resolveInspectorRoot(component?.$root || document);
}

function confirmRegionInspectorRemoval(entityLabel, itemName, fallbackLabel) {
  const resolvedLabel = String(itemName || fallbackLabel || "").trim() || fallbackLabel;
  return window.confirm(`Удалить ${entityLabel} "${resolvedLabel}"?`);
}

const clientsInspectorUtils = {
  INSPECTOR_CONFIG,
  INSPECTOR_TEXT,
  confirmRegionInspectorRemoval,
  scheduleRegionInspectorTitleCleanup,
  stripRegionInspectorTitles
};

export {
  INSPECTOR_CONFIG,
  INSPECTOR_TEXT,
  clientsInspectorUtils,
  confirmRegionInspectorRemoval,
  scheduleRegionInspectorTitleCleanup,
  stripRegionInspectorTitles
};
