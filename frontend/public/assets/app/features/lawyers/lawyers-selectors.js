function sortByName(items) {
  return [...(Array.isArray(items) ? items : [])].sort((left, right) =>
    String(left?.fullName || "").localeCompare(String(right?.fullName || ""), "ru")
  );
}

function sortLawyersForBoard(items) {
  const lawyerItems = Array.isArray(items) ? [...items] : [];
  const regionalLawyers = lawyerItems.filter((lawyer) => lawyer?.isRegional);
  const teamLawyers = lawyerItems.filter((lawyer) => !lawyer?.isRegional);

  return [...regionalLawyers, ...teamLawyers];
}

function buildSubordinateManagerMap(lawyers) {
  return (Array.isArray(lawyers) ? lawyers : []).reduce((accumulator, lawyer) => {
    (lawyer?.subordinateIds || []).forEach((subordinateId) => {
      if (subordinateId) {
        accumulator[subordinateId] = lawyer.id;
      }
    });

    return accumulator;
  }, {});
}

function getLawyerById(lawyers, lawyerId) {
  if (!lawyerId) {
    return null;
  }

  return (Array.isArray(lawyers) ? lawyers : []).find((lawyer) => lawyer.id === lawyerId) || null;
}

function buildLawyersWithStats(lawyers, clients, clientProfileDirectory, statusCatalog, regionCatalog) {
  const lawyerItems = Array.isArray(lawyers) ? lawyers : [];
  const clientItems = Array.isArray(clients) ? clients : [];
  const regionNameMap = Object.fromEntries((Array.isArray(regionCatalog) ? regionCatalog : []).map((region) => [region.ident, region.name]));
  const lawyerMap = Object.fromEntries(lawyerItems.map((lawyer) => [lawyer.id, lawyer]));
  const managerMap = buildSubordinateManagerMap(lawyerItems);
  const clientsByLawyerId = clientItems.reduce((accumulator, client) => {
    const lawyerId = clientProfileDirectory?.[client.id]?.lawyerId || "";

    if (!lawyerId) {
      return accumulator;
    }

    if (!accumulator[lawyerId]) {
      accumulator[lawyerId] = [];
    }

    accumulator[lawyerId].push({
      ...client,
      statusLabel: statusCatalog?.[client.statusKey]?.label || client.statusKey,
      statusTone: statusCatalog?.[client.statusKey]?.tone || "new"
    });

    return accumulator;
  }, {});

  Object.values(clientsByLawyerId).forEach((directClients) => {
    directClients.sort((left, right) => String(right.createdAt || "").localeCompare(String(left.createdAt || "")));
  });

  const baseItems = lawyerItems.map((lawyer) => {
    const directClients = clientsByLawyerId[lawyer.id] || [];
    const managerLawyer = lawyerMap[managerMap[lawyer.id] || ""] || null;
    const regionNames = (lawyer.regionIdents || []).map((regionIdent) => regionNameMap[regionIdent] || regionIdent);

    return {
      ...lawyer,
      roleLabel: lawyer.isRegional ? "\u0440\u0435\u0433\u0438\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439" : "\u043e\u0431\u044b\u0447\u043d\u044b\u0439",
      regionNames,
      managedRegionsLabel: regionNames.join(", "),
      directClients,
      clientCount: directClients.length,
      subordinateIds: lawyer.subordinateIds || [],
      subordinateLawyers: [],
      subordinateCount: 0,
      managerId: managerMap[lawyer.id] || "",
      managerLawyer
    };
  });

  const baseMap = Object.fromEntries(baseItems.map((lawyer) => [lawyer.id, lawyer]));

  return baseItems.map((lawyer) => {
    const subordinateLawyers = sortByName((lawyer.subordinateIds || [])
      .map((subordinateId) => baseMap[subordinateId])
      .filter(Boolean));

    return {
      ...lawyer,
      subordinateLawyers,
      subordinateCount: subordinateLawyers.length
    };
  });
}

function getAvailableSubordinateLawyers(lawyers, managerLawyerId) {
  const managerMap = buildSubordinateManagerMap(lawyers);

  return sortByName((Array.isArray(lawyers) ? lawyers : []).filter((lawyer) => {
    if (!lawyer || lawyer.id === managerLawyerId || lawyer.isRegional) {
      return false;
    }

    return !managerMap[lawyer.id] || managerMap[lawyer.id] === managerLawyerId;
  }));
}

function getAssignableLawyers(lawyers) {
  return sortByName(lawyers);
}

const lawyersSelectors = {
  buildLawyersWithStats,
  buildSubordinateManagerMap,
  getAssignableLawyers,
  getAvailableSubordinateLawyers,
  getLawyerById,
  sortLawyersForBoard
};

export {
  buildLawyersWithStats,
  buildSubordinateManagerMap,
  getAssignableLawyers,
  getAvailableSubordinateLawyers,
  getLawyerById,
  lawyersSelectors,
  sortLawyersForBoard
};
