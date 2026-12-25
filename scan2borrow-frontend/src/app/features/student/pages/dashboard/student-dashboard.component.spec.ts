import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { RenewalService } from '../../../../core/services/renewal.service';
import { StudentDashboardService } from '../../services/student.services';
import { StudentDashboardComponent } from './student-dashboard.component';

describe('StudentDashboardComponent', () => {
  let dashboardMock: {
    load: ReturnType<typeof vi.fn>;
    borrow: ReturnType<typeof vi.fn>;
    returnBook: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    dashboardMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          user: { full_name: 'Ada Lovelace', barcode: 'STU-001', course: 'BSIT', year_level: 3 },
          stats: { active_count: 2, overdue_count: 1, fine_total: 25, on_time_rate: 90 },
          active_loans: [{ id: 10, title: 'Clean Code', due_date: '2026-12-30', status: 'Borrowed' }],
        },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true, message: 'Borrow request submitted.' }),
      returnBook: vi.fn().mockResolvedValue({ ok: true, message: 'Return submitted for review.' }),
    };

    await TestBed.configureTestingModule({
      imports: [StudentDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: StudentDashboardService, useValue: dashboardMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada Lovelace' }) } },
        { provide: ReservationService, useValue: { list: vi.fn().mockResolvedValue({ ok: true, data: { holds: [] } }) } },
        { provide: RenewalService, useValue: { request: vi.fn().mockResolvedValue({ ok: true }) } },
      ],
    }).compileComponents();
  });

  it('loads and renders hero identity, stats cards, and active loans', async () => {
    const fixture = TestBed.createComponent(StudentDashboardComponent);
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Ada Lovelace');
    expect(el.textContent).toContain('STU-001');
    expect(el.querySelector('#active-count')?.textContent?.trim()).toBe('2');
    expect(el.querySelector('#overdue-count')?.textContent?.trim()).toBe('1');
    expect(el.querySelector('#fine-total')?.textContent?.trim()).toBe('\u20B125.00');
    expect(el.querySelector('#on-time-rate')?.textContent?.trim()).toBe('90%');
    expect(el.textContent).toContain('Clean Code');
    expect(el.querySelector('app-status-badge .inst-badge--primary')).toBeTruthy();
    expect(el.querySelectorAll('.stat-card app-ui-icon svg').length).toBe(4);
  });

  it('submits borrow and return requests cleanly', async () => {
    const fixture = TestBed.createComponent(StudentDashboardComponent);
    fixture.componentInstance.borrowBarcode = 'BK-99';
    await fixture.componentInstance.submitBorrow();
    expect(dashboardMock.borrow).toHaveBeenCalledWith('BK-99', '');

    fixture.componentInstance.returnInput = 'TXN-55';
    await fixture.componentInstance.submitReturn();
    expect(dashboardMock.returnBook).toHaveBeenCalledWith('TXN-55');
  });
});
