import { regionMapService } from "../region-map/region-map-service.js";
import { clientsDerivedStateController } from "./clients-derived-state-controller.js";
import { clientsInspectorController } from "./clients-inspector-controller.js";
import { clientsInspectorUtils } from "./clients-inspector-utils.js";
import { clientsLifecycleController } from "./clients-lifecycle-controller.js";
import { clientsMapController } from "./clients-map-controller.js";
import { clientsProfileController } from "./clients-profile-controller.js";
import { clientsSelectors } from "./clients-selectors.js";
import { clientsTasksController } from "./clients-tasks-controller.js";
import { clientsUiController } from "./clients-ui-controller.js";

function definePart(target, part) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(part));
}

function resolveClientsFeatureDependencies() {
  return {
    regionMapFeature: regionMapService,
    clientsSelectors,
    clientsMapController,
    clientsLifecycleController,
    clientsDerivedStateController,
    clientsUiController,
    clientsInspectorController,
    clientsProfileController,
    clientsTasksController,
    clientsInspectorUtils
  };
}

const clientsFeatureDependencies = {
  definePart,
  resolveClientsFeatureDependencies
};

export { clientsFeatureDependencies, definePart, resolveClientsFeatureDependencies };
