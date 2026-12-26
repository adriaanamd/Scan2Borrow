import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestProfileService } from '@app/features/guest/services/guest.services';
import { GuestPassComponent } from '@app/features/guest/pages/pass/guest-pass.component';

describe('GuestPassComponent', () => {
  it('displays visitor government ID verification pass details', async () => {
    const profileMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { visitor: { full_name: 'Maria Clara', id_type: 'National ID', id_barcode: 'PH-999' } },
      }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestPassComponent],
      providers: [
        provideRouter([]),
        { provide: GuestProfileService, useValue: profileMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Maria Clara' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestPassComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('National ID');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('PH-999');
  });
});
