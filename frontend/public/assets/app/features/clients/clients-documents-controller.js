import { createClientsClientDocumentsController } from "./clients-client-documents-controller.js";
import { documentsShared } from "./clients-documents-shared.js";
import { createClientsRegionDocumentsController } from "./clients-region-documents-controller.js";

function definePart(target, part) {
  return Object.defineProperties(target, Object.getOwnPropertyDescriptors(part));
}

function createClientsDocumentsController() {
  const controller = {
    formatDocumentSize: documentsShared.formatDocumentSize
  };

  definePart(controller, createClientsRegionDocumentsController({
    documentsShared
  }));
  definePart(controller, createClientsClientDocumentsController({
    documentsShared
  }));

  return controller;
}

const clientsDocumentsController = {
  createClientsDocumentsController
};

export { clientsDocumentsController, createClientsDocumentsController };
