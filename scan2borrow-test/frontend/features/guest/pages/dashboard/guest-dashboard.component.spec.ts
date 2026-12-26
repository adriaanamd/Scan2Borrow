import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestDashboardService } from '@app/features/guest/services/guest.services';
import { GuestDashboardComponent } from '@app/features/guest/pages/dashboard/guest-dashboard.component';

describe('GuestDashboardComponent', () => {
  it('loads and displays visitor identity and stats', async () => {
    const dashMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          visitor: { full_name: 'Juan Dela Cruz', purpose: 'Research', id_barcode: 'NAT-123' },
          stats: { active_count: 1, history_count: 3 },
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [GuestDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: GuestDashboardService, useValue: dashMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Juan Dela Cruz' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Juan Dela Cruz');
    expect(el.textContent).toContain('Research');
    expect(el.textContent).toContain('NAT-123');
    expect(el.querySelectorAll('.stat-card app-ui-icon svg').length).toBe(3);
  });
});
