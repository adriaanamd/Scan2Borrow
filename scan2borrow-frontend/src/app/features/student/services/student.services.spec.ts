import { TestBed } from '@angular/core/testing';
import { ApiClient } from '../../../core/api/api-client';
import {
  ReceiptService,
  StudentDashboardService,
  StudentProfileChangeService,
  StudentSearchService,
  StudentSettingsService,
} from './student.services';

describe('student services', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: ApiClient, useValue: apiMock }],
    });
  });

  it('StudentDashboardService loads dashboard and posts borrow/return actions', async () => {
    const svc = TestBed.inject(StudentDashboardService);
    await svc.load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/dashboard', {});

    await svc.borrow('BK-1', '2026-12-31');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/dashboard', {
      action: 'borrow',
      book_barcode: 'BK-1',
      due_date: '2026-12-31',
    });

    await svc.returnBook('TXN-100');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/dashboard', {
      action: 'return_unified',
      return_input: 'TXN-100',
    });
  });

  it('StudentSearchService searches catalog and submits borrow requests', async () => {
    const svc = TestBed.inject(StudentSearchService);
    await svc.search({ q: 'clean code', category: 'CS' });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/books', {
      q: 'clean code',
      category: 'CS',
    });

    await svc.borrow('BK-2');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/borrow', {
      action: 'borrow',
      book_barcode: 'BK-2',
    });
  });

  it('StudentSettingsService, ProfileChangeService, and ReceiptService hit exact endpoints', async () => {
    const settings = TestBed.inject(StudentSettingsService);
    await settings.profile();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/settings', {});

    const changes = TestBed.inject(StudentProfileChangeService);
    const fd = new FormData();
    await changes.submit(fd);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/settings', fd);

    const receipt = TestBed.inject(ReceiptService);
    await receipt.load('RCPT-42');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/receipt', { code: 'RCPT-42' });
  });
});
