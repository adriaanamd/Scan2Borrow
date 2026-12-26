import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { ProfileOtpComponent } from '@app/features/auth/pages/profile-otp/profile-otp.component';

describe('ProfileOtpComponent', () => {
  it('renders mobile number verification copy and reuses OTP resend flow', async () => {
    const authMock = {
      verifyGuestOtp: vi.fn().mockResolvedValue({ ok: true }),
      resendGuestOtp: vi.fn().mockResolvedValue({ ok: true, message: 'Sent new code.' }),
    };
    await TestBed.configureTestingModule({
      imports: [ProfileOtpComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProfileOtpComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Verify New Mobile Number');
    await fixture.componentInstance.resend();
    expect(authMock.resendGuestOtp).toHaveBeenCalled();
  });
});
