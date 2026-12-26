import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import {
  StaffApprovalService,
  StaffCirculationService,
  StaffDashboardService,
} from '@app/features/staff/services/staff-operations.services';
import { StaffDashboardComponent } from '@app/features/staff/pages/dashboard/staff-dashboard.component';

describe('StaffDashboardComponent', () => {
  it('renders vanilla-parity KPIs, all overview charts, rankings, recent activity, and approval modals', async () => {
    const dashMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          stats: {
            total_books: 340,
            available_books: 280,
            borrowed_books: 50,
            borrowers: 95,
            active_loans: 18,
            overdue_loans: 3,
            pending_approvals: 2,
          },
          pending: [
            {
              id: 77,
              borrower: 'Ada Lovelace',
              id_barcode: 'STU-001',
              title: 'Analytical Engine',
              author: 'Babbage',
              book_count: 2,
              borrow_date: '2026-12-20',
              due_date: '2026-12-27',
            },
          ],
          return_approvals: [
            {
              id: 88,
              type: 'student',
              borrower: 'Grace Hopper',
              title: 'Compilers',
              book_barcode: 'BK-90',
              due_date: '2026-12-25',
              requested_at: '2026-12-26 08:00:00',
              return_status: 'pending',
            },
          ],
          overview: {
            borrowing_activity: [
              { month: '2026-11', label: 'Nov', count: 12 },
              { month: '2026-12', label: 'Dec', count: 9 },
            ],
            category_borrowing_activity: {
              months: [{ month: '2026-11', label: 'Nov' }, { month: '2026-12', label: 'Dec' }],
              series: [{ name: 'Computer Science', counts: [8, 5] }],
            },
            loan_status: { available: 280, borrowed: 50, overdue: 3, pending: 2 },
            category_breakdown: [{ name: 'Computer Science', count: 120 }],
            top_genres: [{ name: 'Computer Science', count: 21 }],
            top_borrowers: Array.from({ length: 6 }, (_, index) => ({
              id: index + 1,
              name: `Borrower ${index + 1}`,
              barcode: `STU-00${index + 1}`,
              borrowing_count: 20 - index,
            })),
            top_course_borrowers: [{ rank: 1, course: 'BSIT', borrower_count: 14 }],
            recent_activity: [
              {
                transaction_code: 'TX-100',
                borrower: 'Ada Lovelace',
                title: 'Analytical Engine',
                quantity: 1,
                borrow_date: '2026-12-20',
                due_date: '2026-12-27',
                status: 'Borrowed',
              },
            ],
          },
        },
      }),
      notifications: vi.fn().mockResolvedValue({ notifications: [] }),
      returnApprovals: vi.fn().mockResolvedValue({ data: { returns: [] } }),
    };

    const approvalMock = { submit: vi.fn().mockResolvedValue({ ok: true, message: 'Approved.' }) };
    const circMock = { decideReturn: vi.fn().mockResolvedValue({ ok: true, message: 'Return saved.' }) };

    await TestBed.configureTestingModule({
      imports: [StaffDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: StaffDashboardService, useValue: dashMock },
        { provide: StaffApprovalService, useValue: approvalMock },
        { provide: StaffCirculationService, useValue: circMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('340');
    expect(el.textContent).toContain('280');
    expect(el.textContent).toContain('21 total');
    expect(el.textContent).toContain('Computer Science');
    expect(el.textContent).toContain('BSIT');
    expect(el.textContent).toContain('14 borrowers');
    expect(el.textContent).toContain('TX-100');
    expect(el.querySelectorAll('#overview-activity svg.overview-line-chart').length).toBe(1);
    expect(el.querySelectorAll('#overview-category-trend svg.overview-line-chart').length).toBe(1);
    expect(el.querySelector('#overview-status-ring')?.getAttribute('style')).toContain('conic-gradient');
    expect(el.querySelector('#overview-categories')?.getAttribute('style')).toContain('conic-gradient');
    expect(el.querySelectorAll('#overview-borrowers-list .overview-borrower-row').length).toBe(5);

    // Top 10 borrowers modal
    el.querySelector<HTMLButtonElement>('#overview-borrowers-toggle')?.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('#overview-borrowers-modal-list .overview-borrowers-modal-row').length).toBe(6);

    // Borrow approvals modal & action
    fixture.componentInstance.openBorrowApprovalsModal();
    fixture.detectChanges();
    expect(el.textContent).toContain('Analytical Engine');
    await fixture.componentInstance.decideBorrow(77, 'approve');
    expect(approvalMock.submit).toHaveBeenCalledWith('approve', 77);

    // Return approvals reject requires note
    fixture.componentInstance.openReturnApprovalsModal();
    fixture.detectChanges();
    await fixture.componentInstance.decideReturn(
      { id: 88, type: 'student' },
      'reject',
    );
    expect(circMock.decideReturn).not.toHaveBeenCalled();
    expect(fixture.componentInstance.feedback()).toContain('Enter a reason');

    fixture.destroy();
  });
});
