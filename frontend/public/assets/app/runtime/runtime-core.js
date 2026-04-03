import { apiContracts } from "../contracts/api/api-contracts.js";
import { createWorkspaceDataService } from "../services/workspace/workspace-data-service.js";
import { getRegisteredMockData } from "./mock-runtime-registry.js";
import { applyAppBranding } from "./runtime-branding.js";
import { runtimeConfig } from "./runtime-config.js";
import { setThemeVariables } from "../../runtime/theme-tokens.js";

  const DEFAULT_CONFIG = {
    api: {
      baseUrl: "/api",
      timeoutMs: 10000,
      credentials: "same-origin",
      csrfCookieName: "csrftoken",
      csrfHeaderName: "X-CSRFToken",
      csrfMetaSelector: 'meta[name="csrf-token"]'
    },
    auth: {
      codeLength: 6
    },
    clients: {
      perPage: 6,
      transitionOutMs: 120,
      transitionInMs: 180
    },
    dataSource: {
      mode: "mock"
    },
    routes: {
      login: "./index.html",
      organizer: "./clients.html#organizer",
      clients: "./clients.html",
      lawyers: "./clients.html#lawyers",
      workspace: "./clients.html"
    },
    tabs: ["organizer", "clients", "lawyers"]
  };

  const APP_CONFIG = {
    ...DEFAULT_CONFIG,
    ...runtimeConfig,
    api: {
      ...DEFAULT_CONFIG.api,
      ...(runtimeConfig.api || {})
    },
    auth: {
      ...DEFAULT_CONFIG.auth,
      ...(runtimeConfig.auth || {})
    },
    clients: {
      ...DEFAULT_CONFIG.clients,
      ...(runtimeConfig.clients || {})
    },
    dataSource: {
      ...DEFAULT_CONFIG.dataSource,
      ...(runtimeConfig.dataSource || {})
    },
    routes: {
      ...DEFAULT_CONFIG.routes,
      ...(runtimeConfig.routes || {})
    }
  };

  const TAB_TITLES = Object.freeze({
    organizer: "IkuCRM",
    clients: "IkuCRM",
    lawyers: "IkuCRM"
  });

  const WORKSPACE_MUTATION_METHODS = Object.freeze([
    "updateAccount",
    "createClient",
    "updateClientProfile",
    "deleteClient",
    "uploadClientDocument",
    "removeClientDocument",
    "uploadRegionDocument",
    "removeRegionDocument",
    "discardPendingNewCourts",
    "removePendingCourt",
    "saveRegionCourt",
    "deleteRegionCourt",
    "addRegionCourt",
    "createLawyer",
    "issueLawyerAccount",
    "deleteLawyer",
    "createClientTask",
    "updateClientTask",
    "deleteClientTask",
    "completeClientTask",
    "updateLawyerRegionalStatus",
    "toggleLawyerRegion",
    "assignSubordinateLawyer",
    "removeSubordinateLawyer",
    "updateClientLawyer"
  ]);

  const SAFE_HTTP_METHODS = Object.freeze(["GET", "HEAD", "OPTIONS", "TRACE"]);

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function normalizeSearchValue(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/С‘/g, "Рµ");
  }

  function sortByDateDesc(items, fieldName) {
    return [...items].sort((left, right) => String(right[fieldName] || "").localeCompare(String(left[fieldName] || "")));
  }

  function sortByDateAsc(items, fieldName) {
    return [...items].sort((left, right) => String(left[fieldName] || "").localeCompare(String(right[fieldName] || "")));
  }

  function normalizeWorkspaceMutationResult(payload) {
    const normalized = apiContracts.normalizeWorkspaceMutation(payload);
    const result = normalized && typeof normalized === "object"
      ? { ...normalized }
      : {};

    if (Array.isArray(result.clients)) {
      result.clients = sortByDateDesc(result.clients, "createdAt");
    }

    if (Array.isArray(result.tasks)) {
      result.tasks = sortByDateAsc(result.tasks, "dueDate");
    }

    if (Array.isArray(result.activityLog)) {
      result.activityLog = sortByDateDesc(result.activityLog, "createdAt");
    }

    return result;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function getStoredTheme() {
    return localStorage.getItem("ikucrm-theme") || "light";
  }

  function getStoredAccent() {
    return localStorage.getItem("ikucrm-accent") || "default";
  }

  function applyTheme(theme, accent) {
    const currentAccent = accent || getStoredAccent();
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("theme-dark", isDark);
    document.body?.classList.toggle("theme-dark", isDark);

    setThemeVariables(theme, currentAccent);
    applyAppBranding(theme, currentAccent);

    document.dispatchEvent(new CustomEvent("iku:theme-change", {
      detail: {
        theme,
        accent: currentAccent
      }
    }));
  }

  function getTabFromHash() {
    const hashValue = (window.location.hash || "").replace(/^#/, "");
    if (hashValue) {
      return APP_CONFIG.tabs.includes(hashValue) ? hashValue : "clients";
    }

    const pathname = String(window.location.pathname || "").toLowerCase();
    if (pathname.endsWith("/organizer.html") || pathname.endsWith("\\organizer.html") || pathname.endsWith("organizer.html")) {
      return "organizer";
    }

    return "clients";
  }

  function goToRoute(path) {
    window.location.href = path;
  }

  function getMockData() {
    return getRegisteredMockData();
  }

  function readCookie(cookieName) {
    const normalizedName = String(cookieName || "").trim();

    if (!normalizedName || typeof document === "undefined") {
      return "";
    }

    const cookieValue = document.cookie
      .split(";")
      .map((cookiePart) => cookiePart.trim())
      .find((cookiePart) => cookiePart.startsWith(`${normalizedName}=`));

    if (!cookieValue) {
      return "";
    }

    return decodeURIComponent(cookieValue.slice(normalizedName.length + 1));
  }

  function readCsrfToken(config) {
    const metaSelector = String(config?.csrfMetaSelector || "").trim();

    if (metaSelector && typeof document !== "undefined") {
      const metaToken = document.querySelector(metaSelector)?.getAttribute("content");
      if (metaToken) {
        return metaToken;
      }
    }

    return readCookie(config?.csrfCookieName || "csrftoken");
  }

  function normalizeApiFieldErrors(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return {};
    }

    return Object.entries(payload).reduce((fieldErrors, [fieldName, value]) => {
      if (["detail", "message", "error", "non_field_errors"].includes(fieldName)) {
        return fieldErrors;
      }

      if (Array.isArray(value)) {
        const normalizedItems = value
          .map((item) => String(item || "").trim())
          .filter(Boolean);

        if (normalizedItems.length) {
          fieldErrors[fieldName] = normalizedItems;
        }

        return fieldErrors;
      }

      if (typeof value === "string" && value.trim()) {
        fieldErrors[fieldName] = [value.trim()];
      }

      return fieldErrors;
    }, {});
  }

  function getDefaultApiErrorMessage(status, fallbackMessage) {
    if (status === 400) {
      return "Проверьте заполненные данные и попробуйте снова.";
    }

    if (status === 401) {
      return "Сессия истекла или вход не выполнен.";
    }

    if (status === 403) {
      return "Недостаточно прав для этого действия.";
    }

    if (status === 404) {
      return "Запрошенные данные не найдены.";
    }

    if (status >= 500) {
      return "Сервер временно недоступен. Попробуйте позже.";
    }

    return fallbackMessage || "Что-то пошло не так. Попробуйте снова.";
  }

  function normalizeApiErrorMessage(payload, status, fallbackMessage) {
    if (typeof payload === "string" && payload.trim()) {
      return payload.trim();
    }

    if (Array.isArray(payload)) {
      const arrayMessage = payload
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .join(" ");

      if (arrayMessage) {
        return arrayMessage;
      }
    }

    if (payload && typeof payload === "object") {
      if (typeof payload.detail === "string" && payload.detail.trim()) {
        return payload.detail.trim();
      }

      if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message.trim();
      }

      if (typeof payload.error === "string" && payload.error.trim()) {
        return payload.error.trim();
      }

      if (Array.isArray(payload.non_field_errors)) {
        const nonFieldMessage = payload.non_field_errors
          .map((item) => String(item || "").trim())
          .filter(Boolean)
          .join(" ");

        if (nonFieldMessage) {
          return nonFieldMessage;
        }
      }

      const fieldErrors = normalizeApiFieldErrors(payload);
      const firstFieldError = Object.values(fieldErrors)[0]?.[0];

      if (firstFieldError) {
        return firstFieldError;
      }
    }

    return getDefaultApiErrorMessage(status, fallbackMessage);
  }

  function createApiError(response, payload, fallbackMessage) {
    const error = new Error(
      normalizeApiErrorMessage(payload, response?.status || 0, fallbackMessage)
    );

    error.name = "IKUApiError";
    error.status = response?.status || 0;
    error.payload = payload || null;
    error.fieldErrors = normalizeApiFieldErrors(payload);
    return error;
  }

  function createTimeoutError(timeoutMs) {
    const error = new Error(`Превышено время ожидания ответа (${timeoutMs} мс).`);
    error.name = "IKUApiTimeoutError";
    error.status = 0;
    error.payload = null;
    error.fieldErrors = {};
    return error;
  }

  function shouldFallbackToMock(error) {
    const status = typeof error?.status === "number" ? error.status : 0;

    if (!status) {
      return true;
    }

    return status === 404 || status >= 500;
  }

  function getApiErrorMessage(error, fallbackMessage) {
    if (error && typeof error.message === "string" && error.message.trim()) {
      return error.message.trim();
    }

    if (error && typeof error.status === "number") {
      return getDefaultApiErrorMessage(error.status, fallbackMessage);
    }

    return fallbackMessage || "Что-то пошло не так. Попробуйте снова.";
  }

  function createHttpClient(config) {
    const normalizedConfig = {
      baseUrl: String(config?.baseUrl || "").replace(/\/$/, ""),
      timeoutMs: config?.timeoutMs || 10000,
      credentials: config?.credentials || "same-origin",
      csrfCookieName: config?.csrfCookieName || "csrftoken",
      csrfHeaderName: config?.csrfHeaderName || "X-CSRFToken",
      csrfMetaSelector: config?.csrfMetaSelector || 'meta[name="csrf-token"]'
    };

    async function request(path, options) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), normalizedConfig.timeoutMs);
      const method = String(options?.method || "GET").toUpperCase();
      const headers = new Headers((options && options.headers) || {});
      const hasBody = Object.prototype.hasOwnProperty.call(options || {}, "body") && options.body !== undefined;
      const csrfToken = !SAFE_HTTP_METHODS.includes(method)
        ? readCsrfToken(normalizedConfig)
        : "";

      const isFormDataBody = typeof FormData !== "undefined" && options?.body instanceof FormData;

      if (hasBody && !isFormDataBody && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }

      if (csrfToken && !headers.has(normalizedConfig.csrfHeaderName)) {
        headers.set(normalizedConfig.csrfHeaderName, csrfToken);
      }

      try {
        const response = await fetch(`${normalizedConfig.baseUrl}${path}`, {
          ...(options || {}),
          credentials: options?.credentials || normalizedConfig.credentials,
          headers,
          signal: controller.signal
        });

        const contentType = response.headers.get("content-type") || "";
        const hasJsonResponse = contentType.includes("json");
        const payload = response.status === 204
          ? null
          : hasJsonResponse
            ? await response.json().catch(() => null)
            : null;

        if (!response.ok) {
          throw createApiError(response, payload);
        }

        if (!hasJsonResponse) {
          return null;
        }

        return payload;
      } catch (error) {
        if (error?.name === "AbortError") {
          throw createTimeoutError(normalizedConfig.timeoutMs);
        }

        throw error;
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    return {
      get(path, options) {
        return request(path, { ...(options || {}), method: "GET" });
      },
      post(path, body, options) {
        return request(path, {
          ...(options || {}),
          method: "POST",
          body: JSON.stringify(body)
        });
      },
      postForm(path, formData, options) {
        return request(path, {
          ...(options || {}),
          method: "POST",
          body: formData
        });
      }
    };
  }

  function createMockAuthRepository() {
    return {
      async getBootstrapData() {
        return apiContracts.normalizeAuthBootstrap(Object.freeze(getMockData().auth || {}), APP_CONFIG.auth.codeLength);
      },
      async requestLoginCode() {
        return { ok: true };
      },
      async verifyLoginCode() {
        return { ok: true };
      }
    };
  }

  function createMockWorkspaceRepository() {
    const workspaceDataService = createWorkspaceDataService();
    const repository = {
      async getBootstrapData() {
        const normalized = apiContracts.normalizeWorkspaceBootstrap(getMockData());
        return {
          ...normalized,
          clients: sortByDateDesc(normalized.clients, "createdAt")
        };
      }
    };

    WORKSPACE_MUTATION_METHODS.forEach((methodName) => {
      repository[methodName] = async (snapshot, payload) => normalizeWorkspaceMutationResult(
        workspaceDataService?.[methodName]?.(snapshot || {}, payload) || {}
      );
    });

    return repository;
  }

  function createApiAuthRepository(httpClient) {
    return {
      async getBootstrapData() {
        const payload = await httpClient.get(apiContracts.auth.bootstrap);
        return apiContracts.normalizeAuthBootstrap(payload, APP_CONFIG.auth.codeLength);
      },
      requestLoginCode(payload) {
        return httpClient.post(apiContracts.auth.requestCode, payload);
      },
      verifyLoginCode(payload) {
        return httpClient.post(apiContracts.auth.verifyCode, payload);
      }
    };
  }

  function createApiWorkspaceRepository(httpClient) {
    const workspaceDataService = createWorkspaceDataService();
    const repository = {
      async getBootstrapData() {
        const payload = await httpClient.get(apiContracts.workspace.bootstrap);
        const normalized = apiContracts.normalizeWorkspaceBootstrap(payload);
        return {
          ...normalized,
          clients: sortByDateDesc(normalized.clients, "createdAt")
        };
      }
    };

    WORKSPACE_MUTATION_METHODS.forEach((methodName) => {
      const route = apiContracts.workspace?.mutations?.[methodName];

      repository[methodName] = async (snapshot, payload) => {
        if (
          (
            methodName === "removeClientDocument"
            || methodName === "removeRegionDocument"
            || methodName === "uploadClientDocument"
            || methodName === "uploadRegionDocument"
          )
          && payload?.isUploaded
        ) {
          return normalizeWorkspaceMutationResult(
            workspaceDataService?.[methodName]?.(snapshot || {}, payload) || {}
          );
        }

        if (!route) {
          return {};
        }

        let response;
        if (methodName === "uploadClientDocument" || methodName === "uploadRegionDocument") {
          const formData = new FormData();
          if (methodName === "uploadClientDocument") {
            formData.append("clientId", String(payload?.clientId || "").trim());
          } else {
            formData.append("regionIdent", String(payload?.regionIdent || "").trim());
          }
          if (payload?.file instanceof File) {
            formData.append("file", payload.file);
          }
          if (payload?.category) {
            formData.append("category", String(payload.category));
          }
          if (payload?.temporaryDocumentId) {
            formData.append("temporaryDocumentId", String(payload.temporaryDocumentId));
          }
          response = await httpClient.postForm(route, formData);
        } else {
          response = await httpClient.post(route, payload || {});
        }
        const patch = normalizeWorkspaceMutationResult(response || {});

        if (methodName === "uploadClientDocument") {
          const clientId = String(payload?.clientId || "").trim();
          const temporaryDocumentId = String(payload?.temporaryDocumentId || "").trim();
          if (clientId && temporaryDocumentId) {
            return {
              ...patch,
              uploadedClientDocuments: {
                ...(snapshot?.uploadedClientDocuments || {}),
                [clientId]: (snapshot?.uploadedClientDocuments?.[clientId] || []).filter(
                  (item) => item.id !== temporaryDocumentId
                )
              }
            };
          }
        }

        if (methodName === "uploadRegionDocument") {
          const regionIdent = String(payload?.regionIdent || "").trim();
          const temporaryDocumentId = String(payload?.temporaryDocumentId || "").trim();
          if (regionIdent && temporaryDocumentId) {
            return {
              ...patch,
              uploadedRegionDocuments: {
                ...(snapshot?.uploadedRegionDocuments || {}),
                [regionIdent]: (snapshot?.uploadedRegionDocuments?.[regionIdent] || []).filter(
                  (item) => item.id !== temporaryDocumentId
                )
              }
            };
          }
        }

        if (methodName === "deleteClient") {
          const clientId = String(payload?.clientId || "").trim();

          if (clientId) {
            const nextUploadedClientDocuments = {
              ...(snapshot?.uploadedClientDocuments || {})
            };
            delete nextUploadedClientDocuments[clientId];
            return {
              ...patch,
              uploadedClientDocuments: nextUploadedClientDocuments
            };
          }
        }

        return patch;
      };
    });

    return repository;
  }

  function createHybridAuthRepository(apiRepository, fallbackRepository) {
    return {
      async getBootstrapData() {
        try {
          return await apiRepository.getBootstrapData();
        } catch (error) {
          if (!shouldFallbackToMock(error)) {
            throw error;
          }

          return fallbackRepository.getBootstrapData();
        }
      },
      async requestLoginCode(payload) {
        try {
          return await apiRepository.requestLoginCode(payload);
        } catch (error) {
          if (!shouldFallbackToMock(error)) {
            throw error;
          }

          return fallbackRepository.requestLoginCode(payload);
        }
      },
      async verifyLoginCode(payload) {
        try {
          return await apiRepository.verifyLoginCode(payload);
        } catch (error) {
          if (!shouldFallbackToMock(error)) {
            throw error;
          }

          return fallbackRepository.verifyLoginCode(payload);
        }
      }
    };
  }

  function createHybridWorkspaceRepository(apiRepository, fallbackRepository) {
    const repository = {
      async getBootstrapData() {
        try {
          return await apiRepository.getBootstrapData();
        } catch (error) {
          if (!shouldFallbackToMock(error)) {
            throw error;
          }

          return fallbackRepository.getBootstrapData();
        }
      }
    };

    WORKSPACE_MUTATION_METHODS.forEach((methodName) => {
      repository[methodName] = async (snapshot, payload) => {
        try {
          return await apiRepository[methodName](snapshot, payload);
        } catch (error) {
          if (!shouldFallbackToMock(error)) {
            throw error;
          }

          return fallbackRepository[methodName](snapshot, payload);
        }
      };
    });

    return repository;
  }

  function createRepositories() {
    const mockAuthRepository = createMockAuthRepository();
    const mockWorkspaceRepository = createMockWorkspaceRepository();

    if (APP_CONFIG.dataSource.mode === "api") {
      const httpClient = createHttpClient(APP_CONFIG.api);
      return {
        authRepository: createApiAuthRepository(httpClient),
        workspaceRepository: createApiWorkspaceRepository(httpClient)
      };
    }

    if (APP_CONFIG.dataSource.mode === "hybrid") {
      const httpClient = createHttpClient(APP_CONFIG.api);
      return {
        authRepository: createHybridAuthRepository(createApiAuthRepository(httpClient), mockAuthRepository),
        workspaceRepository: createHybridWorkspaceRepository(createApiWorkspaceRepository(httpClient), mockWorkspaceRepository)
      };
    }

    return {
      authRepository: mockAuthRepository,
      workspaceRepository: mockWorkspaceRepository
    };
  }

  const appRuntime = {
    APP_CONFIG,
    TAB_TITLES,
    applyTheme,
    clamp,
    createRepositories,
    getApiErrorMessage,
    getStoredAccent,
    getStoredTheme,
    getTabFromHash,
    goToRoute,
    normalizeSearchValue,
    readFileAsDataUrl
  };

export {
  APP_CONFIG,
  TAB_TITLES,
  appRuntime,
  applyTheme,
  clamp,
  createRepositories,
  getApiErrorMessage,
  getStoredAccent,
  getStoredTheme,
  getTabFromHash,
  goToRoute,
  normalizeSearchValue,
  readFileAsDataUrl
};
