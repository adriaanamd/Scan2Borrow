import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffDashboardService } from '../../services/staff-operations.services';
import { StaffDashboardComponent } from './staff-dashboard.component';

describe('StaffDashboardComponent', () => {
  it('loads staff stats and overview chart', async () => {
    const dashMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          stats: { total_titles: 120, total_copies: 340, active_loans: 18, overdue_loans: 3, total_borrowers: 95 },
          chart: [{ label: 'Mon', value: 12 }, { label: 'Tue', value: 9 }],
        },
      }),
    };
    await TestBed.configureTestingModule({
      imports: [StaffDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: StaffDashboardService, useValue: dashMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('120');
    expect(el.textContent).toContain('340');
    expect(el.textContent).toContain('Mon');
    expect(el.querySelectorAll('a.stat-card').length).toBe(4);
    expect(el.querySelectorAll('.stat-card app-ui-icon svg').length).toBe(4);
  });
});
