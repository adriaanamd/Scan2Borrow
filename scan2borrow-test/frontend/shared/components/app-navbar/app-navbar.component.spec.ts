import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService } from '@app/core/services/confirmation.service';
import { AppNavbarComponent } from '@app/shared/components/app-navbar/app-navbar.component';

describe('AppNavbarComponent', () => {
  let confirmMock: { confirm: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    confirmMock = { confirm: vi.fn().mockResolvedValue(false) };
    await TestBed.configureTestingModule({
      imports: [AppNavbarComponent],
      providers: [
        provideRouter([]),
        { provide: ConfirmationService, useValue: confirmMock },
      ],
    }).compileComponents();
  });

  it('renders student navigation links including settings, search, history, and activity', () => {
    const fixture = TestBed.createComponent(AppNavbarComponent);
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a[data-nav-path]'))
      .map((a) => a.getAttribute('data-nav-path'));

    expect(links).toEqual([
      '/student/settings',
      '/student/dashboard',
      '/student/search',
      '/student/history',
      '/student/activity',
    ]);
  });

  it('renders teacher navigation links with Borrow Books and Borrowing History', () => {
    const fixture = TestBed.createComponent(AppNavbarComponent);
    fixture.componentRef.setInput('role', 'teacher');
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Borrow Books');
    expect(text).toContain('Borrowing History');
    expect(text).toContain('Activity Logs');
  });

  it('renders admin, librarian, library aide, and guest menus accurately', () => {
    const fixture = TestBed.createComponent(AppNavbarComponent);

    fixture.componentRef.setInput('role', 'admin');
    fixture.componentRef.setInput('accessProfile', 'system_admin');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Developer');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Guest Requests');

    fixture.componentRef.setInput('role', 'librarian');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Developer');

    fixture.componentRef.setInput('role', 'admin');
    fixture.componentRef.setInput('accessProfile', 'library_aide');
    fixture.detectChanges();
    const aideLinks = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a[data-nav-path]'))
      .map((a) => a.getAttribute('data-nav-path'));
    expect(aideLinks).toContain('/staff/aide/dashboard');
    expect(aideLinks).toContain('/staff/notify');
    expect(aideLinks).not.toContain('/admin/api-docs');

    fixture.componentRef.setInput('role', 'guest');
    fixture.componentRef.setInput('accessProfile', '');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Government ID');
  });

  it('prompts confirmation before logging out', () => {
    const fixture = TestBed.createComponent(AppNavbarComponent);
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();
    const logout = (fixture.nativeElement as HTMLElement).querySelector('a.nav-logout') as HTMLAnchorElement;
    logout.click();
    expect(confirmMock.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Log out?', confirmLabel: 'Log out' }),
    );
  });

  it('uses monochrome SVG icons and shows institutional subtitle and footer metadata', () => {
    const fixture = TestBed.createComponent(AppNavbarComponent);
    fixture.componentRef.setInput('role', 'admin');
    fixture.componentRef.setInput('accessProfile', 'system_admin');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('app-ui-icon svg').length).toBeGreaterThanOrEqual(9);
    expect(el.querySelector('.sidebar-brand-subtitle')?.textContent).toContain('Library System');
    expect(el.querySelector('.sidebar-institution-meta')?.textContent).toContain('Binalbagan Catholic College');
  });
});
