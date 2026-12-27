import { inject, Injectable } from '@angular/core';
import { API_FETCH_IMPL, ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';
import {
  ApiDocsCatalogPayload,
  ApiEndpointItem,
  ApiExecutionResult,
} from '../models/api-docs.models';
import {
  buildFormBodyEntries,
  buildQueryString,
  formatResponseBody,
  isMutatingMethod,
  normalizeMethod,
  parseParameters,
  resolveRequestUrl,
} from '../pages/api-docs/api-docs.utils';

@Injectable({ providedIn: 'root' })
export class AdminStaffService {
  private readonly api = inject(ApiClient);
  list(search = ''): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/admin/staff', { bsearch: search });
  }
  courses(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/admin/courses', {});
  }
  addCourse(name: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/courses', { name });
  }
  action(action: string, userId: number | string, values: Record<string, unknown> = {}): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/staff-action', { ...values, action, user_id: userId });
  }
}

@Injectable({ providedIn: 'root' })
export class AdminBackupService {
  private readonly api = inject(ApiClient);

  list(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/admin/backups', {});
  }

  create(): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/backups', {});
  }

  downloadUrl(id: string): string {
    return `/scan2borrow/api/admin/backups/download?${new URLSearchParams({ id })}`;
  }

  restoreById(id: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/backups/restore', { id });
  }

  restoreFromJson(backupJson: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/backups/restore', { backup_json: backupJson });
  }
}

@Injectable({ providedIn: 'root' })
export class ProfileChangeRequestService {
  private readonly api = inject(ApiClient);
  list(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/admin/profile-change-requests', {});
  }
  action(action: string, requestId: number | string, reviewNote = ''): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/admin/profile-change-request-action', {
      action,
      request_id: requestId,
      review_note: reviewNote,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffGuestRequestService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/guest-requests', {});
  }
  review(id: number | string, action: string, notes = ''): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/guest-action', { id, action, notes });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffOverdueService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/overdue', {});
  }
}

@Injectable({ providedIn: 'root' })
export class StaffNotificationService {
  private readonly api = inject(ApiClient);
  load(params: Record<string, string | number | boolean | null | undefined> = { action: 'pending_approvals' }): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/notifications', params);
  }
  markViewed(notificationId: number | string, notificationType: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/notifications/viewed', {
      notification_id: notificationId,
      notification_type: notificationType,
    });
  }
  send(userId: number | string, channel: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/notify', { user_id: userId, channel });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffRenewalService {
  private readonly api = inject(ApiClient);
  list(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/renewals');
  }
  decide(renewalId: number | string, action: string, note = ''): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/renewals/action', {
      renewal_id: Number(renewalId),
      action,
      note,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffReservationService {
  private readonly api = inject(ApiClient);
  list(status = ''): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/reservations', { status });
  }
  fulfil(holdId: number | string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/reservations/action', {
      hold_id: Number(holdId),
      action: 'fulfil',
    });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffBookReportService {
  private readonly api = inject(ApiClient);
  load(titleId: number | string): Promise<ApiPayload> {
    const id = Number(titleId);
    if (!Number.isInteger(id) || id < 1) {
      return Promise.reject(new Error('A valid title ID is required.'));
    }
    return this.api.get('/scan2borrow/api/staff/book-report', { title_id: id });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffReportService {
  private readonly api = inject(ApiClient);

  load({ type = 'borrowed', from = '', to = '', category = '' } = {}): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/reports', { type, from, to, category });
  }

  exportUrl({ type = 'borrowed', from = '', to = '', category = '' } = {}): string {
    const query = new URLSearchParams({ type });
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    if (category) query.set('category', category);
    return `/scan2borrow/api/staff/reports/export?${query}`;
  }

  printUrl({ type = 'borrowed', from = '', to = '', category = '' } = {}): string {
    const query = new URLSearchParams({ type, print: '1' });
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    if (category) query.set('category', category);
    return `/scan2borrow/staff/reports?${query}`;
  }
}

@Injectable({ providedIn: 'root' })
export class ApiDocsService {
  private readonly api = inject(ApiClient);
  private readonly fetchImpl = inject(API_FETCH_IMPL);

  load(): Promise<ApiPayload<ApiDocsCatalogPayload>> {
    return this.api.get<ApiDocsCatalogPayload>('/scan2borrow/api/admin/api-docs', {});
  }

  csrfToken(): string {
    return typeof this.api.csrf === 'function' ? this.api.csrf() : '';
  }

  async execute(
    endpoint: ApiEndpointItem,
    serverBaseUrl: string,
    values: Record<string, string> = {},
  ): Promise<ApiExecutionResult> {
    const method = normalizeMethod(endpoint.method);
    const params = parseParameters(endpoint.parameters);
    const baseUrl = resolveRequestUrl(serverBaseUrl, endpoint.path);
    const qs = buildQueryString(params, values);
    const url = qs ? `${baseUrl}?${qs}` : baseUrl;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Requested-With': 'fetch',
    };

    let body: BodyInit | null = null;
    if (isMutatingMethod(method)) {
      const formParams = new URLSearchParams();
      for (const [key, value] of buildFormBodyEntries(params, values, this.csrfToken())) {
        formParams.append(key, value);
      }
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = formParams;
    }

    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const response = await this.fetchImpl(url, {
        method,
        headers,
        body,
        credentials: 'same-origin',
      });
      const finished = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const durationMs = Math.max(0, Math.round(finished - started));
      const contentType = response.headers?.get?.('content-type') || '';
      const responseHeaders: Array<{ key: string; value: string }> = [];
      response.headers?.forEach?.((value, key) => {
        responseHeaders.push({ key, value });
      });
      const rawBody = typeof response.text === 'function' ? await response.text() : '';
      const { formatted, isJson } = formatResponseBody(rawBody, contentType);

      return {
        method,
        url,
        status: response.status,
        statusText: response.statusText || (response.ok ? 'OK' : 'Error'),
        durationMs,
        contentType,
        headers: responseHeaders,
        body: rawBody,
        formattedBody: formatted,
        isJson,
        ok: response.ok,
      };
    } catch (error) {
      const finished = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        method,
        url,
        status: 0,
        statusText: 'Network Error',
        durationMs: Math.max(0, Math.round(finished - started)),
        contentType: '',
        headers: [],
        body: '',
        formattedBody: '',
        isJson: false,
        ok: false,
        networkError: error instanceof Error ? error.message : 'Unable to reach server.',
      };
    }
  }
}
