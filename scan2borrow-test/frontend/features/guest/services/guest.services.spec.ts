import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import {
  GuestBorrowedService,
  GuestBorrowRequestService,
  GuestCatalogService,
  GuestDashboardService,
  GuestHistoryService,
  GuestProfileService,
  GuestReceiptService,
  GuestReturnService,
} from '@app/features/guest/services/guest.services';

describe('guest services', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: ApiClient, useValue: apiMock }] });
  });

  it('calls every guest API endpoint with exact paths and params', async () => {
    await TestBed.inject(GuestDashboardService).load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/dashboard', {});

    await TestBed.inject(GuestCatalogService).browse({ q: 'history' });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/books', { q: 'history' });

    await TestBed.inject(GuestBorrowedService).load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/borrowed', {});

    await TestBed.inject(GuestHistoryService).load({ page: 1 });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/history', { page: 1 });

    await TestBed.inject(GuestBorrowRequestService).submit({ book_barcode: 'BK-1' });
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/guest/borrow', { book_barcode: 'BK-1' });

    await TestBed.inject(GuestReturnService).submit({ loan_id: 4 });
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/guest/return', { loan_id: 4 });

    const profile = TestBed.inject(GuestProfileService);
    await profile.load();
    await profile.update({ email: 'g@example.com' });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/profile', {});
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/guest/profile', { email: 'g@example.com' });

    await TestBed.inject(GuestReceiptService).load('12');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/guest/receipt', { id: '12' });
  });
});
