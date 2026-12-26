import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import {
  BorrowerService,
  clearCirculationHandoff,
  InventoryService,
  readCirculationHandoff,
  saveCirculationHandoff,
  StaffApprovalService,
  StaffCirculationService,
  StaffDashboardService,
} from '@app/features/staff/services/staff-operations.services';

describe('staff operations services', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    sessionStorage.clear();
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: ApiClient, useValue: apiMock }] });
  });

  it('calls inventory, borrower, approval, dashboard, and circulation endpoints', async () => {
    const inv = TestBed.inject(InventoryService);
    await inv.listTitles({ search: 'clean' });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/books', { action: 'list', search: 'clean' });

    await inv.listCopies(7);
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/book-copies', { title_id: 7 });

    const borrowers = TestBed.inject(BorrowerService);
    await borrowers.lookupByBarcode('STU-1');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/circulation/borrower', { barcode: 'STU-1' });

    const approval = TestBed.inject(StaffApprovalService);
    await approval.submit('approve', 9);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/borrowing-action', {
      action: 'approve',
      borrowing_id: 9,
    });

    await TestBed.inject(StaffDashboardService).load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/dashboard', {});

    const circ = TestBed.inject(StaffCirculationService);
    await circ.decideReturn('approve', 'student', 5, 'OK');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/return-action', {
      action: 'approve',
      type: 'student',
      id: 5,
      note: 'OK',
    });
  });

  it('persists, reads, and clears circulation handoff payloads', () => {
    expect(saveCirculationHandoff(sessionStorage, { borrowerBarcode: 'STU-9', copyBarcodes: ['C1', 'C1', 'C2'] })).toBe(true);
    expect(readCirculationHandoff(sessionStorage)).toEqual({ borrowerBarcode: 'STU-9', copyBarcodes: ['C1', 'C2'] });
    clearCirculationHandoff(sessionStorage);
    expect(readCirculationHandoff(sessionStorage)).toBeNull();
  });
});
