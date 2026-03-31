import { bootstrapApplication } from "./shared/bootstrap-application.js";
import { loadWorkspaceViewPartials } from "./shared/load-workspace-view-partials.js";

async function bootstrapClientsPage() {
  await loadWorkspaceViewPartials();
  await bootstrapApplication();
}

void bootstrapClientsPage();
