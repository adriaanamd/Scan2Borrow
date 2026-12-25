import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';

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
