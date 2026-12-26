import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@app/features/auth/services/auth.service';
import { LoginComponent } from '@app/features/auth/pages/login/login.component';

describe('LoginComponent', () => {
  let authMock: { loginBorrower: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    authMock = { loginBorrower: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();
    router = TestBed.inject(Router);
  });

  it('renders borrower login layout with brand panel, barcode input, and links', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-auth-brand')).toBeTruthy();
    expect(el.querySelector('#barcode')).toBeTruthy();
    expect(el.textContent).toContain('Borrower access');
    expect(el.textContent).toContain('Register New Borrower');
    expect(el.textContent).toContain('Staff / Librarian Login');
  });

  it('redirects to registration when backend flags registration_required', async () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    authMock.loginBorrower.mockResolvedValue({
      ok: false,
      data: { registration_required: true, role: 'teacher' },
    });

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.barcode = 'TCH-009';
    await fixture.componentInstance.submit();

    expect(navSpy).toHaveBeenCalledWith(['/register'], { queryParams: { role: 'teacher' } });
  });

  it('shows an error alert on failed login', async () => {
    authMock.loginBorrower.mockRejectedValue(new Error('Invalid ID barcode.'));
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.barcode = 'BAD';
    await fixture.componentInstance.submit();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('#login-error')?.textContent).toContain(
      'Invalid ID barcode.',
    );
  });

  it('displays institutional borrower support guidance and SVG staff link icon', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.auth-institution-note')?.textContent).toContain('Binalbagan Catholic College');
    expect(el.querySelector('a[href="/staff/login"] app-ui-icon')).toBeTruthy();
  });
});
