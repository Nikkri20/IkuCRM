import { INSPECTOR_TEXT } from "./clients-inspector-utils.js";
import { createClientsCreateClientController } from "./clients-create-client-controller.js";
import { createClientsProfileViewController } from "./clients-profile-view-controller.js";
import { getClientsListStore } from "./clients-store-access.js";

function buildClientProfileDraft(profile) {
  return {
    fullName: profile.fullName || "",
    phone: profile.phone || "",
    email: profile.email || "",
    city: profile.city || "",
    telegram: profile.telegram || "",
    vk: profile.vk || "",
    statusKey: profile.statusKey || "newDeal",
    regionIdent: profile.regionIdent || "",
    regionName: profile.regionName || ""
  };
}

function buildNewClientDraft(component) {
  const clientsListStore = getClientsListStore(component);
  const defaultRegionIdent = component.isRegionLockedByRole
    ? component.assignedRegionIdent
    : (clientsListStore.selectedRegionIdent !== "all" ? clientsListStore.selectedRegionIdent : "");
  const defaultRegionOption = component.sortedRegionOptions.find((region) => region.ident === defaultRegionIdent);

  return {
    fullName: "",
    phone: "",
    email: "",
    city: "",
    telegram: "",
    vk: "",
    statusKey: "newDeal",
    lawyerId: "",
    regionIdent: defaultRegionOption?.ident || "",
    regionName: defaultRegionOption?.name || ""
  };
}

function mapCreateClientDocuments(files, localFileCategory = INSPECTOR_TEXT.localFileCategory || "Локальный файл") {
  return files.map((file, index) => ({
    id: `draft-client-document-${Date.now()}-${index}`,
    name: file.name,
    category: localFileCategory,
    updatedAt: new Date().toISOString().slice(0, 10),
    sizeLabel: "",
    file,
    isUploading: false,
    isUploadComplete: false,
    uploadProgress: 0
  }));
}

function createClientsProfileController(dependencies) {
  const profileViewController = createClientsProfileViewController({
    ...dependencies,
    buildClientProfileDraft
  });
  const createClientController = createClientsCreateClientController({
    ...dependencies,
    buildNewClientDraft,
    mapCreateClientDocuments
  });

  return {
    ...profileViewController,
    ...createClientController
  };
}

const clientsProfileController = {
  createClientsProfileController
};

export {
  buildClientProfileDraft,
  buildNewClientDraft,
  clientsProfileController,
  createClientsProfileController,
  mapCreateClientDocuments
};


