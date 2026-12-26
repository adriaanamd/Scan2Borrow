import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import {
  ReceiptService,
  StudentDashboardService,
  StudentProfileChangeService,
  StudentSearchService,
  StudentSettingsService,
} from '@app/features/student/services/student.services';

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

  it('StudentSearchService searches catalog, tracks {search}, looks up barcodes, and supports role-scoped bulk borrow', async () => {
    const svc = TestBed.inject(StudentSearchService);
    await svc.search({ q: 'clean code', category: 'CS' });
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/books', {
      q: 'clean code',
      category: 'CS',
    });

    await svc.search({ search: 'calculus' }, 'teacher');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/books', {
      search: 'calculus',
    });

    await svc.trackSearch('algorithms', 'teacher');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/search-history', {
      search: 'algorithms',
    });

    await svc.recommendations('teacher');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/recommendations');

    await svc.lookupBarcode('BK-99', 'teacher');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/borrow/lookup', {
      barcode: 'BK-99',
    });

    await svc.borrow('BK-2');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/borrow', {
      action: 'borrow',
      book_barcode: 'BK-2',
    });

    await svc.borrowBulk([{ title_id: 7, quantity: 2, barcodes: ['BK-7A'] }], '2026-12-31', 'teacher');
    const [path, body] = apiMock.post.mock.calls.at(-1) as [string, FormData];
    expect(path).toBe('/scan2borrow/api/teacher/borrow');
    expect(body instanceof FormData).toBe(true);
    expect(body.get('action')).toBe('borrow');
    expect(body.get('due_date')).toBe('2026-12-31');
    expect(body.get('items[0][title_id]')).toBe('7');
    expect(body.get('items[0][quantity]')).toBe('2');
    expect(body.getAll('items[0][barcodes][]')).toEqual(['BK-7A']);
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
