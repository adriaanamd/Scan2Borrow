import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';
import { CirculationHandoff } from '../models/staff.models';

export const CIRCULATION_HANDOFF_KEY = 'scan2borrow.circulation.handoff';

export function saveCirculationHandoff(
  storage: Storage | null | undefined,
  { borrowerBarcode = '', copyBarcodes = [] }: Partial<CirculationHandoff> = {},
): boolean {
  const borrower = String(borrowerBarcode || '').trim();
  if (!storage || !borrower) return false;
  const copies = Array.from(
    new Set((Array.isArray(copyBarcodes) ? copyBarcodes : []).map((b) => String(b || '').trim()).filter(Boolean)),
  );
  try {
    storage.setItem(CIRCULATION_HANDOFF_KEY, JSON.stringify({ borrowerBarcode: borrower, copyBarcodes: copies }));
    return true;
  } catch {
    return false;
  }
}

export function readCirculationHandoff(storage: Storage | null | undefined): CirculationHandoff | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CIRCULATION_HANDOFF_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CirculationHandoff>;
    const borrowerBarcode = String(value?.borrowerBarcode || '').trim();
    if (!borrowerBarcode) return null;
    const copyBarcodes = Array.from(
      new Set((Array.isArray(value?.copyBarcodes) ? value.copyBarcodes : []).map((b) => String(b || '').trim()).filter(Boolean)),
    );
    return { borrowerBarcode, copyBarcodes };
  } catch {
    return null;
  }
}

export function clearCirculationHandoff(storage: Storage | null | undefined): void {
  try {
    storage?.removeItem?.(CIRCULATION_HANDOFF_KEY);
  } catch {
    // ignore storage errors
  }
}

@Injectable({ providedIn: 'root' })
export class StaffDashboardService {
  private readonly api = inject(ApiClient);
  load(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/dashboard', {});
  }
  notifications(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/notifications', { action: 'pending_approvals' });
  }
  returnApprovals(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/return-approvals', {});
  }
}

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly api = inject(ApiClient);
  listTitles(params: Record<string, string | number | boolean | null | undefined> = {}): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/books', { action: 'list', ...params });
  }
  createTitle(data: FormData | Record<string, unknown> = {}): Promise<ApiPayload> {
    if (data instanceof FormData) {
      if (!data.has('action')) data.append('action', 'create_title');
      return this.api.post('/scan2borrow/api/books', data);
    }
    return this.api.post('/scan2borrow/api/books', { action: 'create_title', ...data });
  }
  updateTitle(data: FormData | Record<string, unknown> = {}): Promise<ApiPayload> {
    if (data instanceof FormData) {
      if (!data.has('action')) data.append('action', 'update_title');
      return this.api.post('/scan2borrow/api/books', data);
    }
    return this.api.post('/scan2borrow/api/books', { action: 'update_title', ...data });
  }
  listCopies(titleId: number | string): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/book-copies', { title_id: titleId });
  }
  updateCopy(data: FormData | Record<string, unknown> = {}): Promise<ApiPayload> {
    if (data instanceof FormData) {
      if (!data.has('action')) data.append('action', 'update');
      return this.api.post('/scan2borrow/api/book-copies', data);
    }
    return this.api.post('/scan2borrow/api/book-copies', { action: 'update', ...data });
  }
  copyAction(action: string, ids: (number | string)[]): Promise<ApiPayload> {
    const body = new FormData();
    body.append('action', action);
    ids.forEach((id) => body.append('ids[]', String(id)));
    return this.api.post('/scan2borrow/api/book-copies', body);
  }
  bulkTitleAction(action: 'archive' | 'restore' | 'delete', ids: (number | string)[]): Promise<ApiPayload> {
    const body = new FormData();
    body.append('action', action);
    ids.forEach((id) => body.append('ids[]', String(id)));
    return this.api.post('/scan2borrow/api/books', body);
  }
  archiveTitle(titleId: number | string): Promise<ApiPayload> {
    return this.bulkTitleAction('archive', [titleId]);
  }
}

@Injectable({ providedIn: 'root' })
export class BorrowerService {
  private readonly api = inject(ApiClient);
  search(search = ''): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/borrowers', { search });
  }
  details(id: number | string): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/borrower', { id });
  }
  lookupByBarcode(barcode: string): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/circulation/borrower', { barcode: String(barcode || '').trim() });
  }
  updatePhoto(userId: number | string, photoData: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/borrower/photo', { user_id: userId, photo_data: photoData });
  }
  notify(userId: number | string, channel: string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/notify', { user_id: userId, channel });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffApprovalService {
  private readonly api = inject(ApiClient);
  submit(action: string, borrowingId: number | string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/borrowing-action', { action, borrowing_id: borrowingId });
  }
}

@Injectable({ providedIn: 'root' })
export class StaffCirculationService {
  private readonly api = inject(ApiClient);

  lookupStudent(barcode: string): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/circulation/borrower', { barcode: String(barcode || '').trim() });
  }

  borrow({ borrowerBarcode, bookBarcodes = [], dueDate = '' }: { borrowerBarcode: string; bookBarcodes?: string[]; dueDate?: string }): Promise<ApiPayload> {
    const body = new FormData();
    body.append('borrower_barcode', String(borrowerBarcode || '').trim());
    bookBarcodes.forEach((barcode) => body.append('book_barcodes[]', String(barcode || '').trim()));
    if (dueDate) body.append('due_date', String(dueDate));
    return this.api.post('/scan2borrow/api/staff/circulation/borrow', body);
  }

  returnBooks({ borrowerId, loanIds = [], copyBarcodes = [] }: { borrowerId: number | string; loanIds?: (number | string)[]; copyBarcodes?: string[] }): Promise<ApiPayload> {
    const body = new FormData();
    body.append('borrower_id', String(borrowerId || ''));
    loanIds.forEach((id) => body.append('loan_ids[]', String(id)));
    copyBarcodes.forEach((barcode) => body.append('copy_barcodes[]', String(barcode || '').trim()));
    return this.api.post('/scan2borrow/api/staff/circulation/return', body);
  }

  decideBorrowing(action: string, borrowingId: number | string): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/borrowing-action', {
      action: String(action || '').trim(),
      borrowing_id: Number(borrowingId) || 0,
    });
  }

  decideReturn(action: string, type: string, returnId: number | string, note = ''): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/staff/return-action', {
      action: String(action || '').trim(),
      type: String(type || '').trim(),
      id: Number(returnId) || 0,
      note: String(note || '').trim(),
    });
  }
}
