import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffDashboardService } from '../../services/staff-operations.services';
import { AideDashboardComponent } from './aide-dashboard.component';

describe('AideDashboardComponent', () => {
  it('renders operational desk summary for library aide accounts', async () => {
    await TestBed.configureTestingModule({
      imports: [AideDashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: StaffDashboardService,
          useValue: { load: vi.fn().mockResolvedValue({ ok: true, data: { stats: { active_loans: 9, pending_approvals: 2 } } }) },
        },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Library Aide', access_profile: 'library_aide' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AideDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Library Aide Desk');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('9');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.stat-card app-ui-icon svg').length).toBe(3);
  });
});
