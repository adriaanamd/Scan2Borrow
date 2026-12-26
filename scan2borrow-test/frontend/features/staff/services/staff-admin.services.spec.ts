import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import {
  AdminStaffService,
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
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: ApiClient, useValue: apiMock }] });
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
});
