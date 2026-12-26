import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { ApiError } from '@app/core/api/api-error';
import { authGuard, publicOnlyGuard, roleGuard } from '@app/core/auth/session.guard';
import { SessionService } from '@app/core/auth/session.service';

describe('session guards', () => {
  let sessionMock: {
    load: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
    homePathFor: ReturnType<typeof vi.fn>;
  };
  let routerMock: { createUrlTree: ReturnType<typeof vi.fn> };
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/student/dashboard' } as RouterStateSnapshot;

  beforeEach(() => {
    sessionMock = {
      load: vi.fn(),
      clear: vi.fn(),
      homePathFor: vi.fn((s) => (s?.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard')),
    };
    routerMock = {
      createUrlTree: vi.fn((commands: string[]) => ({ redirectedTo: commands.join('/') }) as unknown as UrlTree),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionService, useValue: sessionMock },
        { provide: Router, useValue: routerMock },
      ],
    });
  });

  it('authGuard allows authenticated sessions and redirects 401/403 to /login', async () => {
    sessionMock.load.mockResolvedValueOnce({ role: 'student' });
    expect(await TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);

    sessionMock.load.mockRejectedValueOnce(new ApiError('Unauthorized', { status: 401 }));
    const result = await TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(sessionMock.clear).toHaveBeenCalled();
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toEqual({ redirectedTo: '/login' });
  });

  it('roleGuard enforces allowed roles and optional access profiles', async () => {
    sessionMock.load.mockResolvedValueOnce({ role: 'student', access_profile: '' });
    const allowStudent = roleGuard(['student']);
    expect(await TestBed.runInInjectionContext(() => allowStudent(route, state))).toBe(true);

    sessionMock.load.mockResolvedValueOnce({ role: 'teacher', access_profile: '' });
    const denied = await TestBed.runInInjectionContext(() => allowStudent(route, state));
    expect(denied).toEqual({ redirectedTo: '/teacher/dashboard' });

    const systemAdminOnly = roleGuard(['admin'], 'system_admin');
    sessionMock.load.mockResolvedValueOnce({ role: 'admin', access_profile: 'library_aide' });
    const aideDenied = await TestBed.runInInjectionContext(() => systemAdminOnly(route, state));
    expect(aideDenied).toEqual({ redirectedTo: '/student/dashboard' });
  });

  it('publicOnlyGuard redirects authenticated users to their dashboard', async () => {
    sessionMock.load.mockResolvedValueOnce({ role: 'student' });
    const result = await TestBed.runInInjectionContext(() => publicOnlyGuard(route, state));
    expect(result).toEqual({ redirectedTo: '/student/dashboard' });

    sessionMock.load.mockRejectedValueOnce(new ApiError('Guest', { status: 401 }));
    expect(await TestBed.runInInjectionContext(() => publicOnlyGuard(route, state))).toBe(true);
  });
});
