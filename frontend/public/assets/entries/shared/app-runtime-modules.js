import "../../runtime/theme-tokens.js";
import "../../app/contracts/api/api-contracts.js";
import "../../app/runtime/runtime-branding.js";
import "../../app/runtime/runtime-core.js";
import "../../app/features/workspace/workspace-scroll-utils.js";
import "../../app/services/workspace/workspace-data-service-shared.js";
import "../../app/services/workspace/account-data-service.js";
import "../../app/services/workspace/clients-data-service.js";
import "../../app/services/workspace/documents-data-service.js";
import "../../app/services/workspace/lawyers-data-service.js";
import "../../app/services/workspace/tasks-data-service.js";
import "../../app/services/workspace/workspace-data-service.js";
import "../../app/features/account/account-feature.js";
import "../../app/features/clients/clients-selectors.js";
import "../../app/features/clients/clients-map-controller.js";
import "../../app/features/clients/clients-lifecycle-controller.js";
import "../../app/features/clients/clients-derived-state-controller.js";
import "../../app/features/clients/clients-ui-controller.js";
import "../../app/features/clients/clients-inspector-utils.js";
import "../../app/features/clients/clients-region-selection-controller.js";
import "../../app/features/clients/clients-courts-controller.js";
import "../../app/features/clients/clients-documents-shared.js";
import "../../app/features/clients/clients-region-documents-controller.js";
import "../../app/features/clients/clients-client-documents-controller.js";
import "../../app/features/clients/clients-tasks-shared.js";
import "../../app/features/clients/clients-tasks-selectors.js";
import "../../app/features/clients/clients-organizer-controller.js";
import "../../app/features/clients/clients-tasks-modal-controller.js";
import "../../app/features/clients/clients-tasks-controller.js";
import "../../app/features/clients/clients-documents-controller.js";
import "../../app/features/clients/clients-inspector-controller.js";
import "../../app/features/clients/clients-profile-view-controller.js";
import "../../app/features/clients/clients-create-client-controller.js";
import "../../app/features/clients/clients-profile-controller.js";
import "../../app/features/clients/clients-feature-config.js";
import "../../app/features/clients/clients-feature-dependencies.js";
import "../../app/features/clients/clients-feature-state.js";
import "../../app/features/clients/clients-feature.js";
import "../../app/features/lawyers/lawyers-selectors.js";
import "../../app/features/lawyers/lawyers-invite-controller.js";
import "../../app/features/lawyers/lawyers-management-controller.js";
import "../../app/features/lawyers/lawyers-client-assignment-controller.js";
import "../../app/features/lawyers/lawyers-feature-config.js";
import "../../app/features/lawyers/lawyers-feature-derived-state.js";
import "../../app/features/lawyers/lawyers-feature.js";
import "../../app/features/auth/auth-feature.js";
import "../../app/features/workspace/workspace-activity-history-feature.js";
import "../../app/features/workspace/workspace-navigation-feature.js";
import "../../app/features/workspace/workspace-feature.js";
import "../../app/bootstrap/app-bootstrap.js";
import { runtimeConfig } from "../../app/runtime/runtime-config.js";

function shouldLoadMockRuntime() {
  const configuredMode = runtimeConfig?.dataSource?.mode;
  return configuredMode !== "api";
}

export async function loadRuntimeModules() {
  if (shouldLoadMockRuntime()) {
    await import("../../data/mock/mock-data.js");
  }
}
