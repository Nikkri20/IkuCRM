function readEnv(name) {
  const value = import.meta.env?.[name];
  return typeof value === "string" ? value.trim() : "";
}

function readNumberEnv(name) {
  const value = Number(readEnv(name));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function readDataSourceMode() {
  const value = readEnv("VITE_IKUCRM_DATA_SOURCE_MODE");
  return ["api", "hybrid", "mock"].includes(value) ? value : "";
}

function createRuntimeConfig() {
  const dataSourceMode = readDataSourceMode();
  const apiBaseUrl = readEnv("VITE_IKUCRM_API_BASE_URL");
  const apiTimeoutMs = readNumberEnv("VITE_IKUCRM_API_TIMEOUT_MS");
  const apiCredentials = readEnv("VITE_IKUCRM_API_CREDENTIALS");

  return {
    ...(dataSourceMode ? { dataSource: { mode: dataSourceMode } } : {}),
    ...(
      apiBaseUrl || apiTimeoutMs || apiCredentials
        ? {
          api: {
            ...(apiBaseUrl ? { baseUrl: apiBaseUrl } : {}),
            ...(apiTimeoutMs ? { timeoutMs: apiTimeoutMs } : {}),
            ...(apiCredentials ? { credentials: apiCredentials } : {})
          }
        }
        : {}
    )
  };
}

const runtimeConfig = Object.freeze(createRuntimeConfig());

export { runtimeConfig };
