import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { AppShellComponent } from '@app/core/layout/app-shell.component';

describe('AppShellComponent', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          notifications: [
            { id: 1, title: 'Due soon', message: 'Return tomorrow', created_at: '2026-12-25', is_read: 0 },
          ],
          unread_count: 1,
        },
      }),
      post: vi.fn().mockResolvedValue({ ok: true }),
    };

    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        {
          provide: SessionService,
          useValue: {
            identity: () => ({ role: 'student', name: 'Grace Hopper', access_profile: '' }),
            current: () => ({ role: 'student', name: 'Grace Hopper', access_profile: '' }),
          },
        },
      ],
    }).compileComponents();
  });

  it('renders topbar title, user identity, and toggles mobile navigation drawer', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.componentRef.setInput('title', 'My Dashboard');
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.topbar-title')?.textContent?.trim()).toBe('My Dashboard');
    expect(el.querySelector('.user-name')?.textContent?.trim()).toBe('Grace Hopper');

    const toggle = el.querySelector('.sidebar-toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('loads and marks borrower notifications as read for students', async () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.componentRef.setInput('title', 'My Dashboard');
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();

    const toggle = (fixture.nativeElement as HTMLElement).querySelector('.borrower-notifications__toggle') as HTMLButtonElement;
    toggle.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/notifications');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Due soon');

    const markAll = (fixture.nativeElement as HTMLElement).querySelector('[data-notification-action="read-all"]') as HTMLButtonElement;
    markAll.click();
    await fixture.whenStable();
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/notifications', { action: 'read_all' });
  });

  it('renders skip-to-content link, BCC institution eyebrow, bell SVG icon, and institutional footer', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.componentRef.setInput('title', 'My Dashboard');
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const skip = el.querySelector('a.skip-link') as HTMLAnchorElement | null;
    expect(skip?.getAttribute('href')).toBe('#main-content');
    expect(el.querySelector('#main-content')).toBeTruthy();
    expect(el.querySelector('.topbar-institution')?.textContent).toContain('Binalbagan Catholic College');
    expect(el.querySelector('.borrower-notifications__toggle app-ui-icon')).toBeTruthy();
    expect(el.querySelector('.app-footer')?.textContent).toContain('Binalbagan Catholic College');
  });
});
