import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestProfileService } from '@app/features/guest/services/guest.services';
import { GuestProfileComponent } from '@app/features/guest/pages/profile/guest-profile.component';

describe('GuestProfileComponent', () => {
  it('loads and updates guest profile settings', async () => {
    const profileMock = {
      load: vi.fn().mockResolvedValue({ ok: true, data: { visitor: { firstname: 'Maria', email: 'm@example.com' } } }),
      update: vi.fn().mockResolvedValue({ ok: true, message: 'Profile updated.' }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestProfileComponent],
      providers: [
        provideRouter([]),
        { provide: GuestProfileService, useValue: profileMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Maria' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestProfileComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.form.firstname).toBe('Maria');

    await fixture.componentInstance.submit();
    expect(profileMock.update).toHaveBeenCalled();
  });
});
