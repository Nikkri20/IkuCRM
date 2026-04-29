import { buildClientProfileFields, getClientsTableHeadStyle } from "./clients-feature-config.js";
import { definePart, resolveClientsFeatureDependencies } from "./clients-feature-dependencies.js";
import { createClientsFeatureState } from "./clients-feature-state.js";

function createClientsFeature(runtime) {
  const {
    APP_CONFIG,
    clamp,
    normalizeSearchValue,
    readFileAsDataUrl
  } = runtime;

  const {
    regionMapFeature,
    clientsSelectors,
    clientsMapController,
    clientsLifecycleController,
    clientsDerivedStateController,
    clientsUiController,
    clientsTasksController,
    clientsInspectorController,
    clientsProfileController,
    clientsInspectorUtils
  } = resolveClientsFeatureDependencies();

  const state = createClientsFeatureState({
    APP_CONFIG,
    maxDocumentsPerClient: clientsInspectorUtils.INSPECTOR_CONFIG.maxRegionDocuments,
    buildClientProfileFields,
    getClientsTableHeadStyle
  });

  definePart(state, clientsLifecycleController.createClientsLifecycleController({
    clientsMapController,
    clientsSelectors,
    regionMapFeature
  }));

  definePart(state, clientsDerivedStateController.createClientsDerivedStateController({
    clamp,
    clientsSelectors,
    normalizeSearchValue
  }));

  definePart(state, clientsUiController.createClientsUiController({
    APP_CONFIG,
    clamp
  }));

  definePart(state, clientsTasksController.createClientsTasksController({
    readFileAsDataUrl
  }));

  definePart(state, clientsInspectorController.createClientsInspectorController());
  definePart(state, clientsProfileController.createClientsProfileController({
    readFileAsDataUrl
  }));

  return state;
}

const clientsFeatureApi = {
  createClientsFeature
};

export { clientsFeatureApi, createClientsFeature };
