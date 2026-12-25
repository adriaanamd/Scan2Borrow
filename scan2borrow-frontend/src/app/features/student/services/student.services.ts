import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';
import { CartItemPayload } from '../../../core/models/bulk-borrow-cart';

export type CatalogRole = 'student' | 'teacher';

@Injectable({ providedIn: 'root' })
export class StudentDashboardService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/dashboard', {});
  }

  borrow(bookBarcode: string, dueDate = ''): Promise<ApiPayload> {
    const body: Record<string, unknown> = { action: 'borrow', book_barcode: bookBarcode };
    if (dueDate) body['due_date'] = dueDate;
    return this.api.post('/scan2borrow/api/student/dashboard', body);
  }

  returnBook(returnInput: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/student/dashboard', {
      action: 'return_unified',
      return_input: returnInput,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class StudentSearchService {
  private readonly api = inject(ApiClient);

  private scope(role: CatalogRole = 'student'): CatalogRole {
    return role === 'teacher' ? 'teacher' : 'student';
  }

  search(
    params: Record<string, string | number | boolean | null | undefined> = {},
    role: CatalogRole = 'student',
  ): Promise<ApiPayload> {
    return this.api.get(`/scan2borrow/api/${this.scope(role)}/books`, params);
  }

  borrow(bookBarcode: string, dueDate = '', role: CatalogRole = 'student'): Promise<ApiPayload> {
    const body: Record<string, unknown> = { action: 'borrow', book_barcode: bookBarcode };
    if (dueDate) body['due_date'] = dueDate;
    return this.api.post(`/scan2borrow/api/${this.scope(role)}/borrow`, body);
  }

  borrowBulk(items: CartItemPayload[], dueDate = '', role: CatalogRole = 'teacher'): Promise<ApiPayload> {
    const form = new FormData();
    form.append('action', 'borrow');
    if (dueDate) form.append('due_date', dueDate);
    items.forEach((item, index) => {
      form.append(`items[${index}][title_id]`, String(item.title_id));
      form.append(`items[${index}][quantity]`, String(item.quantity));
      item.barcodes.forEach((barcode) => form.append(`items[${index}][barcodes][]`, barcode));
    });
    return this.api.post(`/scan2borrow/api/${this.scope(role)}/borrow`, form);
  }

  lookupBarcode(barcode: string, role: CatalogRole = 'student'): Promise<ApiPayload> {
    return this.api.get(`/scan2borrow/api/${this.scope(role)}/borrow/lookup`, {
      barcode: String(barcode || '').trim(),
    });
  }

  trackSearch(term: string, role: CatalogRole = 'student'): Promise<ApiPayload> {
    return this.api.post(`/scan2borrow/api/${this.scope(role)}/search-history`, {
      search: String(term || '').trim(),
    });
  }

  recommendations(role: CatalogRole = 'student'): Promise<ApiPayload> {
    return this.api.get(`/scan2borrow/api/${this.scope(role)}/recommendations`);
  }
}

@Injectable({ providedIn: 'root' })
export class StudentSettingsService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/dashboard', {});
  }

  profile(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/settings', {});
  }

  submitProfile(formData: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/student/settings', formData);
  }
}

@Injectable({ providedIn: 'root' })
export class StudentProfileChangeService {
  private readonly api = inject(ApiClient);

  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/settings', {});
  }

  submit(formData: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/student/settings', formData);
  }
}

@Injectable({ providedIn: 'root' })
export class ReceiptService {
  private readonly api = inject(ApiClient);

  load(code: string): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/receipt', { code: String(code || '') });
  }
}
