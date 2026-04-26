function buildStatusOptions(catalog) {
  return [
    { value: "all", label: "Все статусы", tone: "all" },
    ...Object.entries(catalog).map(([value, item]) => ({
      value,
      label: item.label,
      tone: item.tone || "new"
    }))
  ];
}

function buildRegionCatalog(clients, mapRegions) {
  const uniqueRegions = new Map();

  (Array.isArray(mapRegions) ? mapRegions : []).forEach((region) => {
    if (!region || !region.ident || !region.name || uniqueRegions.has(region.ident)) {
      return;
    }

    uniqueRegions.set(region.ident, {
      ident: region.ident,
      name: region.name
    });
  });

  clients.forEach((client) => {
    if (!client.regionIdent || !client.regionName || uniqueRegions.has(client.regionIdent)) {
      return;
    }

    uniqueRegions.set(client.regionIdent, {
      ident: client.regionIdent,
      name: client.regionName
    });
  });

  return [...uniqueRegions.values()];
}

function getSortedRegionOptions(regionCatalog, regionCounts) {
  return regionCatalog
    .map((region) => ({
      ...region,
      clientCount: regionCounts[region.ident] || 0
    }))
    .sort((left, right) => {
      if (right.clientCount !== left.clientCount) {
        return right.clientCount - left.clientCount;
      }

      return left.name.localeCompare(right.name, "ru");
    });
}

function getFilteredRegionOptions(sortedRegionOptions, regionQuery, normalizeSearchValue) {
  const query = normalizeSearchValue(regionQuery);
  return sortedRegionOptions.filter((region) => !query || normalizeSearchValue(region.name).includes(query));
}

function getSelectedRegionOption(sortedRegionOptions, selectedRegionIdent) {
  if (selectedRegionIdent === "all") {
    return {
      ident: "all",
      name: "Все области"
    };
  }

  return sortedRegionOptions.find((region) => region.ident === selectedRegionIdent) || null;
}

function getFilteredClients(clients, filters, normalizeSearchValue) {
  const { selectedRegionIdent, statusFilter, searchQuery } = filters;
  const query = normalizeSearchValue(searchQuery);

  return clients.filter((client) => {
    const matchesRegion = selectedRegionIdent === "all" || client.regionIdent === selectedRegionIdent;
    const matchesStatus = statusFilter === "all" || client.statusKey === statusFilter;
    const haystack = normalizeSearchValue([
      client.fullName,
      client.phone,
      client.email,
      client.city,
      client.regionName
    ].join(" "));
    const matchesQuery = !query || haystack.includes(query);

    return matchesRegion && matchesStatus && matchesQuery;
  });
}

function getRegionPanelTitle(selectedRegionIdent, selectedRegionOption) {
  if (selectedRegionIdent === "all") {
    return "Суды по регионам";
  }

  return selectedRegionOption?.name || "Панель региона";
}

function getRegionPanelGroups(selectedRegionIdent, sortedRegionOptions, regionCourtDirectory) {
  const availableRegions = sortedRegionOptions.filter((region) => {
    const directoryEntry = regionCourtDirectory[region.ident];
    return directoryEntry && Array.isArray(directoryEntry.courts) && directoryEntry.courts.length;
  });

  if (selectedRegionIdent !== "all") {
    const region = availableRegions.find((entry) => entry.ident === selectedRegionIdent);
    if (!region) {
      return [];
    }

    return [{
      ident: region.ident,
      name: region.name,
      courts: regionCourtDirectory[region.ident].courts || []
    }];
  }

  return availableRegions.map((region) => ({
    ident: region.ident,
    name: region.name,
    courts: regionCourtDirectory[region.ident].courts || []
  }));
}

function getRegionDocumentGroups(selectedRegionIdent, sortedRegionOptions, regionDocumentDirectory, uploadedRegionDocuments) {
  const availableRegions = sortedRegionOptions.filter((region) => {
    const seededDocuments = regionDocumentDirectory[region.ident]?.documents || [];
    const uploadedDocuments = uploadedRegionDocuments[region.ident] || [];
    return seededDocuments.length || uploadedDocuments.length;
  });

  const buildGroup = (region) => ({
    ident: region.ident,
    name: region.name,
    documents: [
      ...(regionDocumentDirectory[region.ident]?.documents || []),
      ...(uploadedRegionDocuments[region.ident] || [])
    ]
  });

  if (selectedRegionIdent !== "all") {
    const region = availableRegions.find((entry) => entry.ident === selectedRegionIdent);
    return region ? [buildGroup(region)] : [];
  }

  return availableRegions.map(buildGroup);
}

function getSelectedClient(clients, selectedClientId) {
  if (!selectedClientId) {
    return null;
  }

  return (Array.isArray(clients) ? clients : []).find((client) => client.id === selectedClientId) || null;
}

function getSelectedClientProfile(selectedClient, clientProfileDirectory, statusCatalog) {
  if (!selectedClient) {
    return null;
  }

  const seededProfile = clientProfileDirectory?.[selectedClient.id] || {};
  const statusEntry = statusCatalog?.[selectedClient.statusKey] || {};

  return {
    ...selectedClient,
    avatarUrl: seededProfile.avatarUrl || "",
    telegram: seededProfile.telegram || "",
    vk: seededProfile.vk || "",
    lawyerId: seededProfile.lawyerId || "",
    subtitle: seededProfile.subtitle || statusEntry.label || "",
    statusLabel: statusEntry.label || selectedClient.statusKey,
    statusTone: statusEntry.tone || "new"
  };
}

function getSelectedClientDocuments(selectedClientId, clientDocumentDirectory, uploadedClientDocuments) {
  if (!selectedClientId) {
    return [];
  }

  return [
    ...(clientDocumentDirectory?.[selectedClientId]?.documents || []),
    ...(uploadedClientDocuments?.[selectedClientId] || [])
  ];
}

const clientsSelectors = {
  buildRegionCatalog,
  buildStatusOptions,
  getFilteredClients,
  getSelectedClient,
  getSelectedClientDocuments,
  getSelectedClientProfile,
  getRegionDocumentGroups,
  getFilteredRegionOptions,
  getRegionPanelGroups,
  getRegionPanelTitle,
  getSelectedRegionOption,
  getSortedRegionOptions
};

export {
  buildRegionCatalog,
  buildStatusOptions,
  clientsSelectors,
  getFilteredClients,
  getFilteredRegionOptions,
  getRegionDocumentGroups,
  getRegionPanelGroups,
  getRegionPanelTitle,
  getSelectedClient,
  getSelectedClientDocuments,
  getSelectedClientProfile,
  getSelectedRegionOption,
  getSortedRegionOptions
};
