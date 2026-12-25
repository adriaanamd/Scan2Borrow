import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { ApiError, ApiPayload } from './api-error';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '',
});

export const API_FETCH_IMPL = new InjectionToken<FetchLike>('API_FETCH_IMPL', {
  providedIn: 'root',
  factory: () => globalThis.fetch.bind(globalThis),
});

export interface ApiRequestOptions {
  method?: string;
  body?: FormData | Record<string, unknown> | string | null;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly fetchImpl = inject(API_FETCH_IMPL);
  private readonly document = inject(DOCUMENT);

  csrf(): string {
    return this.document.querySelector<HTMLMetaElement>('meta[name="csrf"]')?.content || '';
  }

  private setCsrf(token: string): void {
    if (!token) return;
    let meta = this.document.querySelector<HTMLMetaElement>('meta[name="csrf"]');
    if (!meta) {
      meta = this.document.createElement('meta');
      meta.name = 'csrf';
      this.document.head.appendChild(meta);
    }
    meta.content = token;
  }

  private async ensureCsrf(): Promise<string> {
    const existing = this.csrf();
    if (existing) return existing;

    const response = await this.fetchImpl(this.baseUrl + '/scan2borrow/api/auth/session', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
    const payload = await this.parseJson<{ csrf?: string }>(response, '/scan2borrow/api/auth/session');
    const token = String(payload?.data?.csrf || '');
    this.setCsrf(token);
    return token;
  }

  private async parseJson<T>(response: Response, path: string): Promise<ApiPayload<T>> {
    const contentType = response.headers?.get?.('content-type') || '';
    if (typeof response.text === 'function') {
      const raw = await response.text();
      if (contentType && !contentType.toLowerCase().includes('json')) {
        throw new ApiError(
          `Expected JSON response from server (HTTP ${response.status}). Check that Apache routes ${path} to the Scan2Borrow PHP backend.`,
          { status: response.status, payload: null },
        );
      }
      try {
        return (raw ? JSON.parse(raw) : {}) as ApiPayload<T>;
      } catch {
        throw new ApiError(
          `Expected JSON response from server (HTTP ${response.status}). Check that Apache routes ${path} to the Scan2Borrow PHP backend.`,
          { status: response.status, payload: null },
        );
      }
    }
    return (await response.json()) as ApiPayload<T>;
  }

  async request<T = Record<string, unknown>>(
    path: string,
    { method = 'GET', body = null, headers = {}, signal }: ApiRequestOptions = {},
  ): Promise<ApiPayload<T>> {
    const requestHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
    let requestBody: BodyInit | null = null;
    const isMutating = method.toUpperCase() !== 'GET' && method.toUpperCase() !== 'HEAD';
    const token = isMutating && body !== null ? await this.ensureCsrf() : this.csrf();

    if (body instanceof FormData) {
      body.append('csrf', token);
      requestBody = body;
    } else if (body && typeof body === 'object') {
      requestHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(body)) {
        if (value !== undefined && value !== null) {
          params.set(key, String(value));
        }
      }
      params.set('csrf', token);
      requestBody = params;
    } else if (typeof body === 'string') {
      requestBody = body;
    }

    const response = await this.fetchImpl(this.baseUrl + path, {
      method,
      body: requestBody,
      headers: requestHeaders,
      credentials: 'same-origin',
      signal,
    });

    const payload = await this.parseJson<T>(response, path);

    if (!response.ok || payload.ok === false || payload.success === false) {
      throw new ApiError(payload.message || payload.errors?.[0] || 'Request failed.', {
        status: response.status,
        payload,
      });
    }

    return payload;
  }

  get<T = Record<string, unknown>>(
    path: string,
    params: Record<string, string | number | boolean | null | undefined> = {},
  ): Promise<ApiPayload<T>> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    }
    const qs = query.toString();
    return this.request<T>(qs ? `${path}?${qs}` : path);
  }

  post<T = Record<string, unknown>>(
    path: string,
    body: FormData | Record<string, unknown> | null = {},
  ): Promise<ApiPayload<T>> {
    return this.request<T>(path, { method: 'POST', body });
  }
}
