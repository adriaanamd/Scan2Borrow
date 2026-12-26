import { TestBed } from '@angular/core/testing';
import { API_FETCH_IMPL, ApiClient } from '@app/core/api/api-client';
import {
  AdminStaffService,
  ApiDocsService,
  ProfileChangeRequestService,
  StaffBookReportService,
  StaffGuestRequestService,
  StaffNotificationService,
  StaffOverdueService,
  StaffRenewalService,
  StaffReportService,
  StaffReservationService,
} from '@app/features/staff/services/staff-admin.services';

describe('staff admin and queue services', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn>; csrf: ReturnType<typeof vi.fn> };
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn(), csrf: vi.fn(() => 'csrf-test-token') };
    fetchMock = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiClient, useValue: apiMock },
        { provide: API_FETCH_IMPL, useValue: fetchMock },
      ],
    });
  });

  it('calls admin, profile change, guest request, overdue, renewal, reservation, and report endpoints', async () => {
    const admin = TestBed.inject(AdminStaffService);
    await admin.list('ana');
    await admin.addCourse('BSCS');
    await admin.action('promote', 2);
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/admin/staff', { bsearch: 'ana' });
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/admin/courses', { name: 'BSCS' });
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/admin/staff-action', { action: 'promote', user_id: 2 });

    await TestBed.inject(ProfileChangeRequestService).action('approve', 4, 'verified');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/admin/profile-change-request-action', {
      action: 'approve',
      request_id: 4,
      review_note: 'verified',
    });

    await TestBed.inject(StaffGuestRequestService).review(7, 'approve', 'ok');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/guest-action', { id: 7, action: 'approve', notes: 'ok' });

    await TestBed.inject(StaffOverdueService).load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/overdue', {});

    await TestBed.inject(StaffRenewalService).decide(3, 'approve', 'ok');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/renewals/action', {
      renewal_id: 3,
      action: 'approve',
      note: 'ok',
    });

    await TestBed.inject(StaffReservationService).fulfil(8);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/reservations/action', {
      hold_id: 8,
      action: 'fulfil',
    });

    const reports = TestBed.inject(StaffReportService);
    expect(reports.exportUrl({ type: 'overdue', category: 'CS' })).toBe(
      '/scan2borrow/api/staff/reports/export?type=overdue&category=CS',
    );

    await TestBed.inject(StaffBookReportService).load(5);
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/book-report', { title_id: 5 });

    await expect(TestBed.inject(StaffBookReportService).load(0)).rejects.toThrow('A valid title ID is required.');

    await TestBed.inject(StaffNotificationService).send(11, 'email');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/staff/notify', { user_id: 11, channel: 'email' });
  });

  it('loads the OpenAPI catalog and executes live Try it out requests without throwing on 4xx', async () => {
    const apiDocs = TestBed.inject(ApiDocsService);
    await apiDocs.load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/admin/api-docs', {});

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: false, errors: ['Forbidden'] }), {
        status: 403,
        statusText: 'Forbidden',
        headers: { 'content-type': 'application/json' },
      }),
    );

    const res = await apiDocs.execute(
      {
        method: 'POST',
        path: '/api/preferences/theme',
        tag: 'Preferences',
        summary: 'Update theme',
        description: 'Saves theme.',
        auth: 'Authenticated session',
        parameters: ['Body: theme=light|dark, csrf'],
        response: 'JSON response.',
      },
      '/scan2borrow',
      { theme: 'dark' },
    );

    expect(res.status).toBe(403);
    expect(res.ok).toBe(false);
    expect(res.isJson).toBe(true);
    expect(res.formattedBody).toContain('"Forbidden"');
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect((init.body as URLSearchParams).get('theme')).toBe('dark');
    expect((init.body as URLSearchParams).get('csrf')).toBe('csrf-test-token');
  });
});
