import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffOverdueService } from '@app/features/staff/services/staff-admin.services';
import { OverdueComponent } from '@app/features/staff/pages/overdue/overdue.component';

describe('OverdueComponent', () => {
  it('loads and displays live overdue loans with borrower, days late, quantity, totals, and notify link', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          overdue: [
            {
              id: 9,
              user_id: 42,
              borrower: 'Ana Reyes',
              id_barcode: 'STU-042',
              title: 'Biology',
              quantity: 2,
              due_date: '2026-12-01',
              days_late: 5,
              fine_amount: 45,
            },
          ],
          total_fine: 45,
        },
      }),
    };
    await TestBed.configureTestingModule({
      imports: [OverdueComponent],
      providers: [
        provideRouter([]),
        { provide: StaffOverdueService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(OverdueComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent || '';
    expect(text).toContain('Ana Reyes');
    expect(text).toContain('STU-042');
    expect(text).toContain('5 day(s)');
    expect(text).toContain('\u20B145.00');
    expect(fixture.componentInstance.totalOverdueBooks()).toBe(2);
    expect(el.querySelector('app-status-badge .inst-badge--danger')).toBeTruthy();
    expect(el.querySelector('a[href*="/staff/notify"]')?.getAttribute('href')).toContain('id=42');
  });
});
