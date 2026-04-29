import { createClientsOrganizerController } from "./clients-organizer-controller.js";
import { createClientsTasksModalController } from "./clients-tasks-modal-controller.js";

function mergeParts(...parts) {
  return parts.reduce((accumulator, part) => (
    Object.defineProperties(accumulator, Object.getOwnPropertyDescriptors(part || {}))
  ), {});
}

function createClientsTasksController(dependencies) {
  return mergeParts(
    createClientsOrganizerController(dependencies),
    createClientsTasksModalController(dependencies)
  );
}

const clientsTasksController = {
  createClientsTasksController
};

export { clientsTasksController, createClientsTasksController };
