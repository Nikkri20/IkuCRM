import { createClientsCourtsController } from "./clients-courts-controller.js";
import { createClientsDocumentsController } from "./clients-documents-controller.js";
import { createClientsRegionSelectionController } from "./clients-region-selection-controller.js";

function definePart(target, part) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(part));
}

function createClientsInspectorController() {
  const controller = {};

  definePart(controller, createClientsRegionSelectionController());
  definePart(controller, createClientsCourtsController());
  definePart(controller, createClientsDocumentsController());

  return controller;
}

const clientsInspectorController = {
  createClientsInspectorController
};

export { clientsInspectorController, createClientsInspectorController };
