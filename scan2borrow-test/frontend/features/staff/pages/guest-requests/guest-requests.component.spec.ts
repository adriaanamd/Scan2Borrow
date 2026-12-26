import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffGuestRequestService } from '@app/features/staff/services/staff-admin.services';
import { GuestRequestsComponent } from '@app/features/staff/pages/guest-requests/guest-requests.component';

describe('GuestRequestsComponent', () => {
  it('renders live guest request fields, opens review modal, requires reject reason, and approves entries', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          requests: [
            {
              id: 14,
              name: 'Juan Cruz',
              visitor_number: 'VIS-014',
              id_barcode: 'GID-014',
              title: 'Rizal Biography',
              author: 'Leon Ma. Guerrero',
              accession: 'ACC-999',
              requested_at: '2026-12-26 09:00:00',
              request_status: 'Pending',
              verification_photo: 'uploads/verif.jpg',
            },
          ],
        },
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

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Juan Cruz');
    expect(el.textContent).toContain('VIS-014');
    expect(el.textContent).toContain('ACC-999');
    expect(el.textContent).toContain('Leon Ma. Guerrero');
    expect(el.querySelector('app-status-badge .inst-badge--warning')).toBeTruthy();

    await fixture.componentInstance.review(14, 'reject', '');
    expect(mock.review).not.toHaveBeenCalled();

    await fixture.componentInstance.review(14, 'approve', 'Verified ID');
    expect(mock.review).toHaveBeenCalledWith(14, 'approve', 'Verified ID');
  });
});
