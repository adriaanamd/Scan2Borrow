import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { RegisterComponent } from '@app/features/auth/pages/register/register.component';

describe('RegisterComponent', () => {
  it('progresses through role, details, and photo steps and loads courses', async () => {
    const authMock = {
      courses: vi.fn().mockResolvedValue({ ok: true, data: { courses: [{ name: 'BSIT' }, { name: 'BSBA' }] } }),
      register: vi.fn().mockResolvedValue({ ok: true, data: { redirect: '/verify-otp', channel: 'email' } }),
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(RegisterComponent);
    await fixture.componentInstance.loadCourses();
    fixture.detectChanges();

    expect(fixture.componentInstance.courses()).toEqual(['BSIT', 'BSBA']);
    expect(fixture.componentInstance.step()).toBe('role');

    fixture.componentInstance.selectRole('student');
    fixture.componentInstance.continueFromRole();
    expect(fixture.componentInstance.step()).toBe('details');

    fixture.componentInstance.form.email = 'ada@example.com';
    fixture.componentInstance.syncOtpChannel();
    expect(fixture.componentInstance.form.otp_channel).toBe('email');

    fixture.componentInstance.step.set('photo');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-camera-capture')).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('clear photo');
    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-current="step"]')).toBeTruthy();
  });
});
