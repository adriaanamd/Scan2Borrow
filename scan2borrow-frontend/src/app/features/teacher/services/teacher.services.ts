import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';
import { CartItemPayload } from '../../../core/models/bulk-borrow-cart';

@Injectable({ providedIn: 'root' })
export class TeacherDashboardService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/teacher/dashboard', {});
  }

  borrow(bookBarcode: string, dueDate = ''): Promise<ApiPayload> {
    const body: Record<string, unknown> = { action: 'borrow', book_barcode: bookBarcode };
    if (dueDate) body['due_date'] = dueDate;
    return this.api.post('/scan2borrow/api/teacher/dashboard', body);
  }

  borrowBulk(items: CartItemPayload[], dueDate = ''): Promise<ApiPayload> {
    const body: Record<string, unknown> = { action: 'borrow', items };
    if (dueDate) body['due_date'] = dueDate;
    return this.api.post('/scan2borrow/api/teacher/dashboard', body);
  }

  returnBook(returnInput: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/teacher/dashboard', {
      action: 'return_unified',
      return_input: returnInput,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherSettingsService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/teacher/dashboard', {});
  }

  profile(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/teacher/settings', {});
  }

  submitProfile(formData: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/teacher/settings', formData);
  }
}

@Injectable({ providedIn: 'root' })
export class TeacherProfileChangeService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/teacher/settings', {});
  }

  submit(formData: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/teacher/settings', formData);
  }
}
