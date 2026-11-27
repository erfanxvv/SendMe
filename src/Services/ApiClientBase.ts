import GLib from "gi://GLib?version=2.0";
import Gio from "gi://Gio?version=2.0";
import Soup from "gi://Soup?version=3.0";
import { CacheManager } from "../Core/CacheManager";

type QueryParams = Record<string, unknown>;
type Filters = Record<string, unknown>;
type RequestBody = Record<string, unknown> | Uint8Array | null;

interface CacheOptions {
  cache?: boolean;
  ttl?: number;
}

interface ApiClientOptions {
  enableCache?: boolean;
  cacheTTL?: number;
  confirmPasswordBaseURL?: string;
  getAccessToken?: () => string | null;
  getRefreshToken?: () => string | null;
  setTokens?: (accessToken: string, refreshToken: string) => void;
  clearTokens?: () => void;
  onUnauthorized?: () => void;
  timeoutMs?: number;
  useCookies?: boolean;
  useBearerAuth?: boolean;
}

export interface ApiResponse<T> {
  status: number;
  data: T;
  headers: Record<string, string>;
}

export class HttpError<T = unknown> extends Error {
  public readonly status: number;
  public readonly statusText: string;
  public readonly data: T | null;

  constructor(status: number, statusText: string, data: T | null = null) {
    super(`HTTP ${status} ${statusText}`);
    this.name = "HttpError";
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

const cacheManager = new CacheManager({
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxSize: 100,
  enableLogging: false, // Set to true for debugging
});

declare const MainUrls: {
  ConfirmPasswordUrl: string;
};

export class ApiClientBase {
  private readonly baseURL: string;
  private readonly confirmPasswordBaseURL?: string;
  private readonly session: Soup.Session;
  private readonly cookieJar: Soup.CookieJar;
  private readonly enableCache: boolean;
  private readonly cacheTTL: number;
  private readonly timeoutMs: number;
  private readonly useBearerAuth: boolean;
  private xsrfToken: string | null = null;
  private sessionInitialized: boolean = false;

  private readonly getAccessToken?: () => string | null;
  private readonly getRefreshToken?: () => string | null;
  private readonly setTokens?: (accessToken: string, refreshToken: string) => void;
  private readonly clearTokens?: () => void;
  private readonly onUnauthorized?: () => void;

  constructor(baseURL: string, options: ApiClientOptions = {}) {
    this.baseURL = baseURL.replace(/\/+$/, "");
    this.confirmPasswordBaseURL = options.confirmPasswordBaseURL?.replace(/\/+$/, "");

    this.enableCache = options.enableCache !== false;
    this.cacheTTL = options.cacheTTL ?? 5 * 60 * 1000;
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.useBearerAuth = options.useBearerAuth ?? false;

    this.getAccessToken = options.getAccessToken;
    this.getRefreshToken = options.getRefreshToken;
    this.setTokens = options.setTokens;
    this.clearTokens = options.clearTokens;
    this.onUnauthorized = options.onUnauthorized;

    this.session = new Soup.Session();

    // Create cookie jar
    this.cookieJar = new Soup.CookieJar();
    this.cookieJar.set_accept_policy(Soup.CookieJarAcceptPolicy.ALWAYS);
    this.session.add_feature(this.cookieJar);

    this.session.set_property("user-agent", "MyApp/1.0");
  }

 
  private detectResponseType(message: Soup.Message): "json" | "text" | "bytes" {
    try {
  
      const contentType = message.response_headers.get_content_type() ?? "";
      
      console.log(`📡 Content-Type: "${contentType}"`);

      if (contentType.includes("application/json") || contentType.includes("+json")) {
        return "json";
      }

      if (
        contentType.startsWith("text/") ||
        contentType.includes("application/xml") ||
        contentType.includes("application/javascript")
      ) {
        return "text";
      }

      return "bytes";
    } catch (error) {
      console.warn("Failed to detect response type:", error);
      return "text"; // Default to text
    }
  }
 
  private async fetchCsrfToken(): Promise<void> {
    return new Promise((resolve, reject) => {
      const baseUrl = this.baseURL.replace(/\/api$/, "");
      const url = `${baseUrl}/sanctum/csrf-cookie`;

      console.log(`🔐 Fetching CSRF from: ${url}`);

      const message = Soup.Message.new("GET", url);
      if (!message) {
        reject(new Error("Failed to create CSRF request"));
        return;
      }

      
      message.request_headers.append("Accept", "application/json");
      message.request_headers.append("X-Requested-With", "XMLHttpRequest");
      message.request_headers.append("User-Agent", "SendMe/1.0");

      this.session.send_and_read_async(
        message,
        GLib.PRIORITY_DEFAULT,
        null,
        (_session, result) => {
          try {
            const bytes = this.session.send_and_read_finish(result);
            const status = message.get_status();

            console.log(`📡 CSRF response status: ${status}`);

            if (status === 204 || (status >= 200 && status < 300)) {
            
              let token: string | null = null;
              
            
              message.response_headers.foreach((name, value) => {
                if (name.toLowerCase() === "set-cookie") {
                  console.log(`📡 Set-Cookie: ${value}`);
                  
                  // Look for XSRF-TOKEN in this header
                  const match = value.match(/XSRF-TOKEN=([^;]+)/);
                  if (match) {
                    try {
                      token = decodeURIComponent(match[1]);
                      console.log(`✅ XSRF token extracted: ${token.substring(0, 20)}...`);
                    } catch {
                      token = match[1];
                      console.log(`✅ XSRF token extracted (raw): ${token.substring(0, 20)}...`);
                    }
                  }
                }
              });

              if (token) {
                this.xsrfToken = token;
                this.sessionInitialized = true;
                resolve();
                return;
              }

           
              GLib.timeout_add(GLib.PRIORITY_DEFAULT, 300, () => {
                const cookieToken = this.getXsrfTokenFromCookieJar();
                if (cookieToken) {
                  this.xsrfToken = cookieToken;
                  this.sessionInitialized = true;
                  console.log(`✅ XSRF token from cookie jar: ${cookieToken.substring(0, 20)}...`);
                } else {
                  console.warn("⚠️ No XSRF token found");
                }
                resolve();
                return GLib.SOURCE_REMOVE;
              });
            } else {
              reject(new Error(`Failed to fetch CSRF: ${status}`));
            }
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }

  private getXsrfTokenFromCookieJar(): string | null {
    try {
      const cookies = this.cookieJar.all_cookies();
      console.log(`🍪 Cookie jar has ${cookies.length} cookies`);
      
      for (const cookie of cookies) {
        if (cookie.name === "XSRF-TOKEN") {
          try {
            return decodeURIComponent(cookie.value);
          } catch {
            return cookie.value;
          }
        }
      }
      return null;
    } catch (error) {
      console.warn("Failed to get XSRF from cookie jar:", error);
      return null;
    }
  }

  private getXsrfToken(): string | null {
    if (this.xsrfToken) {
      return this.xsrfToken;
    }

    const token = this.getXsrfTokenFromCookieJar();
    if (token) {
      this.xsrfToken = token;
      return token;
    }

    return null;
  }

  private async ensureCsrfToken(): Promise<void> {
    if (this.useBearerAuth) {
      return;
    }

    if (this.sessionInitialized && this.xsrfToken) {
      return;
    }

    const existingToken = this.getXsrfToken();
    if (existingToken) {
      this.sessionInitialized = true;
      return;
    }

    console.log("🔄 Fetching CSRF token...");
    await this.fetchCsrfToken();
  }

  async get<T = unknown>(
    endpoint: string,
    params: QueryParams = {},
    filters: Filters = {},
    cacheOptions: CacheOptions = {},
  ): Promise<T> {
    const useCache = cacheOptions.cache !== false && this.enableCache;
    const ttl = cacheOptions.ttl ?? this.cacheTTL;
    const query = this.mergeQuery(params, filters);

    if (useCache) {
      const cacheKey = cacheManager.generateKey(endpoint, params, filters);
      const cachedData = cacheManager.get(cacheKey) as T | null;

      if (cachedData !== null) {
        return cachedData;
      }

      const response = await this.request<T>("GET", endpoint, { query });
      cacheManager.set(cacheKey, response.data, ttl);
      return response.data;
    }

    const response = await this.request<T>("GET", endpoint, { query });
    return response.data;
  }

  async post<T = unknown>(endpoint: string, body: RequestBody = {}): Promise<ApiResponse<T>> {
    await this.ensureCsrfToken();
    const response = await this.request<T>("POST", endpoint, { body });
    this.invalidateCache(endpoint);
    return response;
  }

  async postWeb<T = unknown>(endpoint: string, body: RequestBody = {}): Promise<ApiResponse<T>> {
    const baseURL = this.confirmPasswordBaseURL ?? MainUrls.ConfirmPasswordUrl;
    const response = await this.request<T>("POST", endpoint, {
      body,
      baseURL,
      skipAuthRefresh: true,
    });
    this.invalidateCache(endpoint);
    return response;
  }

  async put<T = unknown>(endpoint: string, body: RequestBody = {}): Promise<ApiResponse<T>> {
    await this.ensureCsrfToken();
    const response = await this.request<T>("PUT", endpoint, { body });
    this.invalidateCache(endpoint);
    return response;
  }

  async patch<T = unknown>(endpoint: string, body: RequestBody = {}): Promise<ApiResponse<T>> {
    await this.ensureCsrfToken();
    const response = await this.request<T>("PATCH", endpoint, { body });
    this.invalidateCache(endpoint);
    return response;
  }

  async delete<T = unknown>(endpoint: string): Promise<ApiResponse<T>> {
    await this.ensureCsrfToken();
    const response = await this.request<T>("DELETE", endpoint);
    this.invalidateCache(endpoint);
    return response;
  }

  invalidateCache(endpoint: string): void {
    const baseEndpoint = endpoint.replace(/\/\d+\/?$/, "");
    cacheManager.invalidateByPattern(baseEndpoint);
  }

  private async request<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    options: {
      body?: RequestBody;
      headers?: Record<string, string>;
      query?: QueryParams;
      timeoutMs?: number;
      responseType?: "json" | "text" | "bytes";
      baseURL?: string;
      skipAuthRefresh?: boolean;
    } = {},
  ): Promise<ApiResponse<T>> {
    try {
      return await this.sendRequest<T>(method, endpoint, options);
    } catch (error) {
      if (
        error instanceof HttpError &&
        error.status === 401 &&
        this.useBearerAuth &&
        !options.skipAuthRefresh &&
        (await this.tryRefreshToken())
      ) {
        return await this.sendRequest<T>(method, endpoint, {
          ...options,
          skipAuthRefresh: true,
        });
      }
      throw error;
    }
  }

  private async tryRefreshToken(): Promise<boolean> {
    const refreshToken = this.getRefreshToken?.();
    if (!refreshToken) {
      this.clearTokens?.();
      this.onUnauthorized?.();
      return false;
    }

    try {
      const refreshResponse = await this.sendRequest<{
        access?: string;
        refresh?: string;
        access_token?: string;
        refresh_token?: string;
      }>("POST", "/auth/refresh", {
        body: { refresh: refreshToken },
        skipAuthRefresh: true,
      });

      const data = refreshResponse.data;
      const newAccessToken = data.access ?? data.access_token;
      const newRefreshToken = data.refresh ?? data.refresh_token;

      if (newAccessToken && newRefreshToken) {
        this.setTokens?.(newAccessToken, newRefreshToken);
        return true;
      }

      this.clearTokens?.();
      this.onUnauthorized?.();
      return false;
    } catch {
      this.clearTokens?.();
      this.onUnauthorized?.();
      return false;
    }
  }

  private async sendRequest<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    options: {
      body?: RequestBody;
      headers?: Record<string, string>;
      query?: QueryParams;
      timeoutMs?: number;
      responseType?: "json" | "text" | "bytes";
      baseURL?: string;
      skipAuthRefresh?: boolean;
    } = {},
  ): Promise<ApiResponse<T>> {
    const baseURL = (options.baseURL ?? this.baseURL).replace(/\/+$/, "");
    const url = this.buildUrl(baseURL, endpoint, options.query);

    console.log(`📡 ${method} ${url}`);

    const message = Soup.Message.new(method, url);
    if (!message) {
      throw new Error(`Failed to create request for ${method} ${url}`);
    }

    const headers = this.buildHeaders(options.headers, options.body);

    console.log(`📡 Headers:`, JSON.stringify(headers, null, 2));

    for (const [key, value] of Object.entries(headers)) {
      message.request_headers.append(key, value);
    }

    if (options.body !== undefined && options.body !== null && method !== "GET") {
      if (options.body instanceof Uint8Array) {
        message.set_request_body_from_bytes(
          "application/octet-stream",
          new GLib.Bytes(options.body),
        );
      } else {
        const json = JSON.stringify(options.body);
        console.log(`📡 Request body: ${json}`);
        const bytes = new TextEncoder().encode(json);
        message.set_request_body_from_bytes(
          "application/json",
          new GLib.Bytes(bytes),
        );
      }
    }

    const bytes = await this.sendAsync(message, options.timeoutMs ?? this.timeoutMs);
    const responseType = options.responseType ?? this.detectResponseType(message);
    const data = this.parseResponseBody<T>(bytes, responseType);
    const status = message.get_status();
    const statusText = message.get_reason_phrase() ?? "";
    const responseHeaders = this.readResponseHeaders(message);

    console.log(`📡 Response status: ${status}, type: ${responseType} , data : ${data}`);

    if (status < 200 || status >= 300) {
      throw new HttpError(status, statusText, data);
    }

    return {
      status,
      data,
      headers: responseHeaders,
    };
  }

  private buildHeaders(
    extraHeaders?: Record<string, string>,
    body?: RequestBody,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...extraHeaders,
    };

    if (!this.useBearerAuth) {
      const xsrfToken = this.getXsrfToken();
      if (xsrfToken) {
        headers["X-XSRF-TOKEN"] = xsrfToken;
        console.log(`✅ Added X-XSRF-TOKEN: ${xsrfToken.substring(0, 20)}...`);
      } else {
        console.warn("⚠️ No XSRF token available for headers");
      }
    }

    if (this.useBearerAuth) {
      const token = this.getAccessToken?.();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    if (!(body instanceof Uint8Array) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    return headers;
  }

  public debugCookies(): void {
    try {
      console.log("=== Cookie Jar Debug ===");
      const cookies = this.cookieJar.all_cookies();
      console.log(`📦 Cookie jar has ${cookies.length} cookies`);
      
      for (const cookie of cookies) {
        console.log(`🍪 ${cookie.name} = ${cookie.value.substring(0, 50)}...`);
        console.log(`   Domain: ${cookie.domain}, Path: ${cookie.path}`);
      }
      
      console.log(`📌 Stored XSRF: ${this.xsrfToken ? this.xsrfToken.substring(0, 20) + '...' : 'NOT SET'}`);
      console.log(`📌 Session initialized: ${this.sessionInitialized}`);
      console.log("=========================");
    } catch (error) {
      console.warn("Failed to debug cookies:", error);
    }
  }

  public async refreshCsrfToken(): Promise<void> {
    this.xsrfToken = null;
    this.sessionInitialized = false;
    await this.fetchCsrfToken();
  }

  async loginUser(email: string, password: string): Promise<any> {
    try {
      console.log("🔄 Starting login...");
      
      // Ensure CSRF token is fetched
      await this.ensureCsrfToken();

      const baseUrl = this.baseURL.replace(/\/api$/, "");
      const url = `${baseUrl}/loginUser`;

      const body = {
        email: email,
        password: password,
        appKey: "kE1vAoZ6p9woFMk6UUTle+yD5nwEeDYUO4siHKf4fn0=",
        appName: "Soundora"
      };

      console.log(`📡 POST ${url}`);
      console.log(`📡 Body:`, body);

      const message = Soup.Message.new("POST", url);
      if (!message) {
        throw new Error("Failed to create login request");
      }

      // Get token
      const token = this.getXsrfToken();
      console.log(`📡 Using XSRF token: ${token ? token.substring(0, 20) + '...' : 'NO TOKEN'}`);

      // Set headers
      message.request_headers.append("Accept", "application/json");
      message.request_headers.append("Content-Type", "application/json");
      message.request_headers.append("X-Requested-With", "XMLHttpRequest");
      if (token) {
        message.request_headers.append("X-XSRF-TOKEN", token);
      }

      // Set body
      const jsonBody = JSON.stringify(body);
      const bytes = new TextEncoder().encode(jsonBody);
      message.set_request_body_from_bytes("application/json", new GLib.Bytes(bytes));

      // Send
      const responseBytes = await this.sendAsync(message, this.timeoutMs);
      const status = message.get_status();
      const statusText = message.get_reason_phrase() ?? "";
      const responseText = new TextDecoder().decode(responseBytes.toArray());

      console.log(`📡 Login response status: ${status} ${statusText}`);
      console.log(`📡 Login response body: ${responseText.substring(0, 200)}...`);

      if (status === 200) {
        try {
          const user = JSON.parse(responseText);
          console.log(`✅ Login successful for: ${user.email || user.name}`);
          return user;
        } catch (parseError) {
          console.error("❌ Failed to parse login response:", parseError);
          return null;
        }
      } else {
        console.error(`❌ Login failed with status ${status}: ${responseText}`);
        return null;
      }
    } catch (error) {
      console.error("❌ Login error:", error);
      return null;
    }
  }

  private buildUrl(baseURL: string, endpoint: string, query?: QueryParams): string {
    const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    let url = `${baseURL}${normalizedEndpoint}`;

    if (!query) {
      return url;
    }

    const parts: string[] = [];

    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (item === undefined || item === null) {
            continue;
          }
          parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
        }
      } else {
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
      }
    }

    if (parts.length > 0) {
      url += `?${parts.join("&")}`;
    }

    return url;
  }

  private mergeQuery(params: QueryParams, filters: Filters): QueryParams {
    return { ...params, ...filters };
  }

  private readResponseHeaders(message: Soup.Message): Record<string, string> {
    const headers: Record<string, string> = {};
    message.response_headers.foreach((name, value) => {
      headers[name] = value;
    });
    return headers;
  }

  private parseResponseBody<T>(
    bytes: GLib.Bytes,
    responseType: "json" | "text" | "bytes"
  ): T {
    const raw = bytes.toArray();

    if (responseType === "bytes") {
      return raw as T;
    }

    const text = new TextDecoder().decode(raw);

    if (responseType === "text") {
      return text as T;
    }

    if (!text.trim()) {
      return null as T;
    }

    try {
      return JSON.parse(text) as T;
    } catch (error) {
      console.warn("Failed to parse JSON:", text.substring(0, 100));
      return text as T;
    }
  }

  private async sendAsync(message: Soup.Message, timeoutMs: number): Promise<GLib.Bytes> {
    return await new Promise<GLib.Bytes>((resolve, reject) => {
      const cancellable = new Gio.Cancellable();
      let finished = false;

      const timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, timeoutMs, () => {
        if (!finished) {
          cancellable.cancel();
        }
        return GLib.SOURCE_REMOVE;
      });

      this.session.send_and_read_async(
        message,
        GLib.PRIORITY_DEFAULT,
        cancellable,
        (_session, result) => {
          finished = true;

          if (timeoutId > 0) {
            GLib.source_remove(timeoutId);
          }

          try {
            const bytes = this.session.send_and_read_finish(result);
            resolve(bytes);
          } catch (error) {
            if (cancellable.is_cancelled()) {
              reject(new Error(`Request timeout after ${timeoutMs}ms`));
              return;
            }
            reject(error);
          }
        },
      );
    });
  }
}