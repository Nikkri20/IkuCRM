function trimValue(value) {
  return String(value || "").trim();
}

function normalizeActivityEntry(entry, fallbackIndex = 0) {
  const sourceEntry = entry && typeof entry === "object" ? entry : {};
  const normalizedRelatedLawyerIds = [...new Set(
    (Array.isArray(sourceEntry.relatedLawyerIds) ? sourceEntry.relatedLawyerIds : [])
      .map((lawyerId) => trimValue(lawyerId))
      .filter(Boolean)
  )];

  const targetLawyerId = trimValue(sourceEntry.targetLawyerId);
  if (targetLawyerId && !normalizedRelatedLawyerIds.includes(targetLawyerId)) {
    normalizedRelatedLawyerIds.unshift(targetLawyerId);
  }

  return {
    id: trimValue(sourceEntry.id) || `activity-${Date.now()}-${fallbackIndex}`,
    kind: trimValue(sourceEntry.kind) || "note",
    summary: trimValue(sourceEntry.summary),
    details: trimValue(sourceEntry.details) || trimValue(sourceEntry.summary),
    actorName: trimValue(sourceEntry.actorName) || "Система",
    actorRole: trimValue(sourceEntry.actorRole),
    targetLawyerId,
    targetClientId: trimValue(sourceEntry.targetClientId),
    relatedLawyerIds: normalizedRelatedLawyerIds,
    createdAt: trimValue(sourceEntry.createdAt) || new Date().toISOString()
  };
}

function sortActivityLog(items) {
  return [...(Array.isArray(items) ? items : [])].sort((left, right) => {
    const dateComparison = String(right?.createdAt || "").localeCompare(String(left?.createdAt || ""), "ru");
    if (dateComparison !== 0) {
      return dateComparison;
    }

    return String(right?.id || "").localeCompare(String(left?.id || ""), "ru");
  });
}

function createActivityEntry(snapshot, payload) {
  const sourcePayload = payload && typeof payload === "object" ? payload : {};
  return normalizeActivityEntry({
    ...sourcePayload,
    actorName: trimValue(sourcePayload.actorName) || trimValue(snapshot?.account?.name) || "Система",
    actorRole: trimValue(sourcePayload.actorRole) || trimValue(snapshot?.account?.role),
    createdAt: trimValue(sourcePayload.createdAt) || new Date().toISOString()
  });
}

function appendActivityLog(currentLog, entries, maxItems = 400) {
  const nextEntries = (Array.isArray(entries) ? entries : [entries])
    .filter(Boolean)
    .map((entry, index) => normalizeActivityEntry(entry, index));

  if (!nextEntries.length) {
    return sortActivityLog(currentLog);
  }

  return sortActivityLog([
    ...nextEntries,
    ...(Array.isArray(currentLog) ? currentLog : [])
  ]).slice(0, maxItems);
}

function cloneItems(items) {
  return (Array.isArray(items) ? items : []).map((item) => ({ ...item }));
}

function buildClientProfileDirectoryEntry(currentEntry, payload) {
  return {
    ...(currentEntry || {}),
    avatarUrl: payload.avatarUrl || "",
    telegram: trimValue(payload.telegram),
    vk: trimValue(payload.vk),
    lawyerId: trimValue(payload.lawyerId)
  };
}

function setClientLawyer(clientProfileDirectory, clientId, lawyerId) {
  return {
    ...clientProfileDirectory,
    [clientId]: {
      ...(clientProfileDirectory?.[clientId] || {}),
      lawyerId: lawyerId || ""
    }
  };
}

const workspaceDataServiceShared = {
  appendActivityLog,
  buildClientProfileDirectoryEntry,
  cloneItems,
  createActivityEntry,
  normalizeActivityEntry,
  setClientLawyer,
  sortActivityLog,
  trimValue
};

export {
  appendActivityLog,
  buildClientProfileDirectoryEntry,
  cloneItems,
  createActivityEntry,
  normalizeActivityEntry,
  setClientLawyer,
  sortActivityLog,
  trimValue,
  workspaceDataServiceShared
};
