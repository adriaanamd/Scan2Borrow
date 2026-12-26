import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { StaffLoginComponent } from '@app/features/auth/pages/staff-login/staff-login.component';

describe('StaffLoginComponent', () => {
  it('renders staff login portal and submits barcode + password credentials', async () => {
    const authMock = { loginStaff: vi.fn().mockRejectedValue(new Error('Invalid credentials.')) };
    await TestBed.configureTestingModule({
      imports: [StaffLoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffLoginComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Staff Portal');
    expect(el.textContent).toContain('Librarian / Administrator Login');

    fixture.componentInstance.barcode = 'ADMIN001';
    fixture.componentInstance.password = 'wrong';
    await fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(authMock.loginStaff).toHaveBeenCalledWith({ barcode: 'ADMIN001', password: 'wrong' });
    expect(el.querySelector('#login-error')?.textContent).toContain('Invalid credentials.');
  });

  it('toggles password visibility for staff login accessibility', async () => {
    await TestBed.configureTestingModule({
      imports: [StaffLoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { loginStaff: vi.fn() } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffLoginComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('#staff-password') as HTMLInputElement;
    const toggle = el.querySelector('[data-toggle-password]') as HTMLButtonElement;

    expect(input.type).toBe('password');
    toggle.click();
    fixture.detectChanges();
    expect(input.type).toBe('text');
  });
});
