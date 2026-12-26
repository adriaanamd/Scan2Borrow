import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffRenewalService } from '@app/features/staff/services/staff-admin.services';
import { StaffRenewalsComponent } from '@app/features/staff/pages/renewals/staff-renewals.component';

describe('StaffRenewalsComponent', () => {
  it('lists pending renewal requests and approves/rejects decisions', async () => {
    const mock = {
      list: vi.fn().mockResolvedValue({
        ok: true,
        data: { renewals: [{ id: 8, title: 'OS Concepts', borrower_name: 'Grace', status: 'pending' }] },
      }),
      decide: vi.fn().mockResolvedValue({ ok: true, message: 'Renewal approved.' }),
    };
    await TestBed.configureTestingModule({
      imports: [StaffRenewalsComponent],
      providers: [
        provideRouter([]),
        { provide: StaffRenewalService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffRenewalsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('OS Concepts');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-status-badge .inst-badge--warning')).toBeTruthy();
    await fixture.componentInstance.decide(8, 'approve');
    expect(mock.decide).toHaveBeenCalledWith(8, 'approve', '');
  });
});
