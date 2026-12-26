import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { GuestRegistrationComponent } from '@app/features/auth/pages/guest-registration/guest-registration.component';

describe('GuestRegistrationComponent', () => {
  it('switches between details and photo steps and submits guest registration', async () => {
    const authMock = {
      registerGuest: vi.fn().mockResolvedValue({ ok: true }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestRegistrationComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestRegistrationComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.step()).toBe('details');
    fixture.componentInstance.setPurpose('Others');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('#otherPurposeWrap')?.classList.contains('d-none')).toBe(false);

    fixture.componentInstance.step.set('photo');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-camera-capture')).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-current="step"]')).toBeTruthy();

    await fixture.componentInstance.submit();
    expect(authMock.registerGuest).toHaveBeenCalled();
  });
});
