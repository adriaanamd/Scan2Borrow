import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ReservationService } from '@app/core/services/reservation.service';
import { RenewalService } from '@app/core/services/renewal.service';
import { StudentDashboardService } from '@app/features/student/services/student.services';
import { StudentDashboardComponent } from '@app/features/student/pages/dashboard/student-dashboard.component';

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

  it('maps live backend dashboard payload shape (user.name, stats.active/overdue/fines, current_loans)', async () => {
    dashboardMock.load.mockResolvedValueOnce({
      ok: true,
      data: {
        user: {
          name: 'Claire Isabella Abad',
          barcode: '230418',
          role: 'Student',
          course: 'Bachelor of Science in Information Technology',
          year_level: '3',
          photo: '',
        },
        stats: { active: 3, overdue: 1, fines: 15, on_time_rate: 85 },
        current_loans: [{ id: 99, title: 'Database Systems', due_date: '2026-12-29', status: 'Borrowed' }],
      },
    });

    const fixture = TestBed.createComponent(StudentDashboardComponent);
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('#borrower-name')?.textContent?.trim()).toBe('Claire Isabella Abad');
    expect(el.querySelector('.user-name')?.textContent?.trim()).toBe('Claire Isabella Abad');
    expect(el.querySelector('#borrower-avatar')?.textContent?.trim()).toBe('CI');
    expect(el.querySelector('#active-count')?.textContent?.trim()).toBe('3');
    expect(el.querySelector('#overdue-count')?.textContent?.trim()).toBe('1');
    expect(el.querySelector('#fine-total')?.textContent?.trim()).toBe('\u20B115.00');
    expect(el.querySelector('#on-time-rate')?.textContent?.trim()).toBe('85%');
    expect(el.textContent).toContain('Database Systems');
    expect(el.querySelector('a.hero-secondary-btn')?.textContent).toContain('Browse Catalog');
  });
});
