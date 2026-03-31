import Alpine from "alpinejs";
import { loadRuntimeModules } from "./app-runtime-modules.js";
import { bootstrapApp } from "../../app/bootstrap/app-bootstrap.js";

let isBootstrapped = false;

export async function bootstrapApplication() {
  if (isBootstrapped) {
    return;
  }

  await loadRuntimeModules();

  isBootstrapped = true;
  window.Alpine = Alpine;
  bootstrapApp();
  Alpine.start();
}
