import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';

@Injectable({ providedIn: 'root' })
export class GuestDashboardService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/dashboard', {});
  }
}

@Injectable({ providedIn: 'root' })
export class GuestCatalogService {
  private readonly api = inject(ApiClient);
  browse(params: Record<string, string | number | boolean | null | undefined> = {}): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/books', params);
  }
}

@Injectable({ providedIn: 'root' })
export class GuestBorrowedService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/borrowed', {});
  }
}

@Injectable({ providedIn: 'root' })
export class GuestHistoryService {
  private readonly api = inject(ApiClient);
  load(params: Record<string, string | number | boolean | null | undefined> = {}): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/history', params);
  }
}

@Injectable({ providedIn: 'root' })
export class GuestBorrowRequestService {
  private readonly api = inject(ApiClient);
  submit(body: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/guest/borrow', body);
  }
}

@Injectable({ providedIn: 'root' })
export class GuestReturnService {
  private readonly api = inject(ApiClient);
  submit(body: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/guest/return', body);
  }
}

@Injectable({ providedIn: 'root' })
export class GuestProfileService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/profile', {});
  }
  update(body: FormData | Record<string, unknown>): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/guest/profile', body);
  }
}

@Injectable({ providedIn: 'root' })
export class GuestReceiptService {
  private readonly api = inject(ApiClient);
  load(id: string | number): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/guest/receipt', { id });
  }
}
