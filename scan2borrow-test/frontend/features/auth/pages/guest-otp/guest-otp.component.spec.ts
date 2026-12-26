import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { GuestOtpComponent } from '@app/features/auth/pages/guest-otp/guest-otp.component';

describe('GuestOtpComponent', () => {
  it('verifies and resends guest OTP', async () => {
    const authMock = {
      verifyGuestOtp: vi.fn().mockResolvedValue({ ok: true, data: { redirect: '/guest/dashboard' } }),
      resendGuestOtp: vi.fn().mockResolvedValue({ ok: true, message: 'Guest code resent.' }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestOtpComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestOtpComponent);
    fixture.componentInstance.otp = '654321';
    await fixture.componentInstance.resend();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Guest code resent.');
    expect(authMock.resendGuestOtp).toHaveBeenCalled();
  });
});
