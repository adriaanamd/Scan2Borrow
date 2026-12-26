import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { RenewalService } from '@app/core/services/renewal.service';
import { ReservationService } from '@app/core/services/reservation.service';
import { TeacherDashboardService } from '@app/features/teacher/services/teacher.services';
import { TeacherDashboardComponent } from '@app/features/teacher/pages/dashboard/teacher-dashboard.component';

describe('TeacherDashboardComponent', () => {
  it('loads faculty identity, stats, active loans, and submits returns', async () => {
    const dashMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          user: { full_name: 'Dr. Turing', department: 'CABAIT', position: 'College Dean', barcode: 'TCH-01' },
          stats: { active_count: 4, overdue_count: 0, fine_total: 0, on_time_rate: 100 },
          active_loans: [{ id: 21, title: 'Computation', due_date: '2026-12-31', status: 'Borrowed' }],
        },
      }),
      borrowBulk: vi.fn().mockResolvedValue({ ok: true }),
      returnBook: vi.fn().mockResolvedValue({ ok: true, message: 'Return sent.' }),
    };

    await TestBed.configureTestingModule({
      imports: [TeacherDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: TeacherDashboardService, useValue: dashMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Dr. Turing' }) } },
        { provide: ReservationService, useValue: { list: vi.fn().mockResolvedValue({ ok: true, data: { holds: [] } }) } },
        { provide: RenewalService, useValue: { request: vi.fn().mockResolvedValue({ ok: true }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Dr. Turing');
    expect(el.textContent).toContain('CABAIT');
    expect(el.textContent).toContain('Computation');
    expect(el.querySelector('app-status-badge .inst-badge--primary')).toBeTruthy();
    expect(el.querySelectorAll('.stat-card app-ui-icon svg').length).toBe(4);

    fixture.componentInstance.returnInput = 'TXN-T1';
    await fixture.componentInstance.submitReturn();
    expect(dashMock.returnBook).toHaveBeenCalledWith('TXN-T1');
  });

  it('maps live backend teacher dashboard payload shape (user.name, stats.active/overdue/fines, current_loans)', async () => {
    const dashMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          user: { name: 'Prof. Ada Lovelace', department: 'CABAIT', position: 'College Dean', barcode: 'TCH-02' },
          stats: { active: 2, overdue: 1, fines: 20, on_time_rate: 75 },
          current_loans: [{ id: 31, title: 'Compiler Design', due_date: '2026-12-30', status: 'Borrowed' }],
        },
      }),
      borrowBulk: vi.fn(),
      returnBook: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [TeacherDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: TeacherDashboardService, useValue: dashMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Prof. Ada Lovelace' }) } },
        { provide: ReservationService, useValue: { list: vi.fn().mockResolvedValue({ ok: true, data: { holds: [] } }) } },
        { provide: RenewalService, useValue: { request: vi.fn().mockResolvedValue({ ok: true }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherDashboardComponent);
    await fixture.componentInstance.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Prof. Ada Lovelace');
    expect(el.textContent).toContain('Compiler Design');
    expect(el.textContent).toContain('\u20B120.00');
  });
});
