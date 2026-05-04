import { createAccountDataService } from "./account-data-service.js";
import { createClientsDataService } from "./clients-data-service.js";
import { createDocumentsDataService } from "./documents-data-service.js";
import { createLawyersDataService } from "./lawyers-data-service.js";
import { createTasksDataService } from "./tasks-data-service.js";

function createWorkspaceDataService() {
  return {
    ...createAccountDataService(),
    ...createClientsDataService(),
    ...createDocumentsDataService(),
    ...createLawyersDataService(),
    ...createTasksDataService()
  };
}

const workspaceDataService = {
  createWorkspaceDataService
};

export { createWorkspaceDataService, workspaceDataService };
