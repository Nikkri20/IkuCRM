export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  headers?: HeadersInit;
  credentials?: RequestCredentials;
  csrfCookieName?: string;
  csrfHeaderName?: string;
  csrfMetaSelector?: string;
}

export interface ApiFieldErrors {
  [fieldName: string]: string[];
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly payload: unknown;
  readonly fieldErrors: ApiFieldErrors;

  constructor(message: string, status: number, payload: unknown, fieldErrors: ApiFieldErrors) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
    this.fieldErrors = fieldErrors;
  }
}

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);

function readCookie(cookieName: string): string {
  const normalizedName = cookieName.trim();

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

function readCsrfToken(config: Pick<ApiClientConfig, "csrfCookieName" | "csrfMetaSelector">): string {
  const metaSelector = config.csrfMetaSelector?.trim();

  if (metaSelector && typeof document !== "undefined") {
    const metaToken = document.querySelector(metaSelector)?.getAttribute("content");
    if (metaToken) {
      return metaToken;
    }
  }

  return readCookie(config.csrfCookieName ?? "csrftoken");
}

function normalizeApiFieldErrors(payload: unknown): ApiFieldErrors {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }

  return Object.entries(payload).reduce<ApiFieldErrors>((fieldErrors, [fieldName, value]) => {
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

function getDefaultApiErrorMessage(status: number, fallbackMessage?: string): string {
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

  return fallbackMessage ?? "Не удалось выполнить запрос.";
}

function normalizeApiErrorMessage(payload: unknown, status: number, fallbackMessage?: string): string {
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
    if ("detail" in payload && typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail.trim();
    }

    if ("message" in payload && typeof payload.message === "string" && payload.message.trim()) {
      return payload.message.trim();
    }

    if ("error" in payload && typeof payload.error === "string" && payload.error.trim()) {
      return payload.error.trim();
    }

    if ("non_field_errors" in payload && Array.isArray(payload.non_field_errors)) {
      const nonFieldMessage = payload.non_field_errors
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .join(" ");

      if (nonFieldMessage) {
        return nonFieldMessage;
      }
    }

    const firstFieldError = Object.values(normalizeApiFieldErrors(payload))[0]?.[0];
    if (firstFieldError) {
      return firstFieldError;
    }
  }

  return getDefaultApiErrorMessage(status, fallbackMessage);
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly headers?: HeadersInit;
  private readonly credentials: RequestCredentials;
  private readonly csrfCookieName: string;
  private readonly csrfHeaderName: string;
  private readonly csrfMetaSelector: string;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.headers = config.headers;
    this.credentials = config.credentials ?? "same-origin";
    this.csrfCookieName = config.csrfCookieName ?? "csrftoken";
    this.csrfHeaderName = config.csrfHeaderName ?? "X-CSRFToken";
    this.csrfMetaSelector = config.csrfMetaSelector ?? 'meta[name="csrf-token"]';
  }

  async get<TResponse>(path: string, init?: RequestInit): Promise<TResponse> {
    return this.request<TResponse>(path, {
      ...(init || {}),
      method: "GET"
    });
  }

  async post<TResponse, TBody = unknown>(path: string, body?: TBody, init?: RequestInit): Promise<TResponse> {
    return this.request<TResponse>(path, {
      ...(init || {}),
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }

  async postForm<TResponse>(path: string, body: FormData, init?: RequestInit): Promise<TResponse> {
    return this.request<TResponse>(path, {
      ...(init || {}),
      method: "POST",
      body
    });
  }

  private async request<TResponse>(path: string, init: RequestInit): Promise<TResponse> {
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(() => controller.abort(), this.timeoutMs);
    const method = String(init.method || "GET").toUpperCase();
    const headers = new Headers(this.headers);

    new Headers(init.headers).forEach((value, key) => {
      headers.set(key, value);
    });

    const isFormDataBody = typeof FormData !== "undefined" && init.body instanceof FormData;

    if (init.body !== undefined && !isFormDataBody && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (!SAFE_HTTP_METHODS.has(method)) {
      const csrfToken = readCsrfToken({
        csrfCookieName: this.csrfCookieName,
        csrfMetaSelector: this.csrfMetaSelector
      });

      if (csrfToken && !headers.has(this.csrfHeaderName)) {
        headers.set(this.csrfHeaderName, csrfToken);
      }
    }

    try {
      const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...init,
        credentials: init.credentials ?? this.credentials,
        headers,
        signal: controller.signal
      });

      if (response.status === 204) {
        return undefined as TResponse;
      }

      const contentType = response.headers.get("content-type") || "";
      const hasJsonResponse = contentType.includes("json");
      const payload = hasJsonResponse
        ? (await response.json().catch(() => null))
        : null;

      if (!response.ok) {
        throw new ApiClientError(
          normalizeApiErrorMessage(payload, response.status),
          response.status,
          payload,
          normalizeApiFieldErrors(payload)
        );
      }

      if (!hasJsonResponse) {
        return undefined as TResponse;
      }

      return payload as TResponse;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiClientError(
          `Превышено время ожидания ответа (${this.timeoutMs} мс).`,
          0,
          null,
          {}
        );
      }

      throw error;
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  }
}
