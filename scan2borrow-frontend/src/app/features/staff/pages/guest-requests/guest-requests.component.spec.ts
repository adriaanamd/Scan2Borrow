import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffGuestRequestService } from '../../services/staff-admin.services';
import { GuestRequestsComponent } from './guest-requests.component';

describe('GuestRequestsComponent', () => {
  it('loads pending guest requests and approves/rejects entries', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { requests: [{ id: 14, visitor_name: 'Juan Cruz', title: 'Rizal Biography', status: 'pending' }] },
      }),
      review: vi.fn().mockResolvedValue({ ok: true, message: 'Approved.' }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestRequestsComponent],
      providers: [
        provideRouter([]),
        { provide: StaffGuestRequestService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestRequestsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Juan Cruz');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-status-badge .inst-badge--warning')).toBeTruthy();
    await fixture.componentInstance.review(14, 'approve');
    expect(mock.review).toHaveBeenCalledWith(14, 'approve', '');
  });
});
