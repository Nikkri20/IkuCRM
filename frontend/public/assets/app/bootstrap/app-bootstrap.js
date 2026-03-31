import { appRuntime } from "../runtime/runtime-core.js";
import { createAuthPage } from "../features/auth/auth-feature.js";
import { createWorkspacePage } from "../features/workspace/workspace-feature.js";

function registerAlpineFactories() {
  const repositories = appRuntime.createRepositories();
  const register = () => {
    window.Alpine.data("authPage", createAuthPage(repositories, appRuntime));
    window.Alpine.data("workspacePage", createWorkspacePage(repositories, appRuntime));
  };

  if (window.Alpine) {
    register();
    return;
  }

  document.addEventListener("alpine:init", register, { once: true });
}

function bootstrapApp() {
  appRuntime.applyTheme(appRuntime.getStoredTheme(), appRuntime.getStoredAccent());
  registerAlpineFactories();
}

export { bootstrapApp };
