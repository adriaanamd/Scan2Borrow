import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';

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

  search(params: Record<string, string | number | boolean | null | undefined> = {}): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/books', params);
  }

  borrow(bookBarcode: string, dueDate = ''): Promise<ApiPayload> {
    const body: Record<string, unknown> = { action: 'borrow', book_barcode: bookBarcode };
    if (dueDate) body['due_date'] = dueDate;
    return this.api.post('/scan2borrow/api/student/borrow', body);
  }

  trackSearch(term: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/student/search-history', { query: term });
  }

  recommendations(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/student/recommendations');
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
