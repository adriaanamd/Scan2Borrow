import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { OtpComponent } from '@app/features/auth/pages/otp/otp.component';

describe('OtpComponent', () => {
  it('sanitizes OTP input to digits, formats countdown, and calls resendOtp', async () => {
    const authMock = {
      verifyOtp: vi.fn().mockResolvedValue({ ok: true, data: { redirect: '/login' } }),
      resendOtp: vi.fn().mockResolvedValue({ ok: true, message: 'Code resent.' }),
    };

    await TestBed.configureTestingModule({
      imports: [OtpComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(OtpComponent);
    fixture.detectChanges();
    fixture.componentInstance.updateOtp('12a34b567');
    expect(fixture.componentInstance.otp).toBe('123456');
    expect(fixture.componentInstance.countdownLabel()).toBe('1:00');

    await fixture.componentInstance.resend();
    fixture.detectChanges();
    expect(authMock.resendOtp).toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('#form-success')?.textContent).toContain('Code resent.');
  });
});
