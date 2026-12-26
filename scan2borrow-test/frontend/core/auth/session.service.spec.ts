import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';

describe('SessionService', () => {
  let apiMock: { get: ReturnType<typeof vi.fn> };
  let service: SessionService;

  beforeEach(() => {
    sessionStorage.clear();
    document.head.innerHTML = '<meta name="csrf" content="csrf-abc" />';
    apiMock = { get: vi.fn() };
    TestBed.configureTestingModule({
      providers: [SessionService, { provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(SessionService);
  });

  afterEach(() => {
    document.head.innerHTML = '';
    sessionStorage.clear();
  });

  it('loads and caches the active session identity', async () => {
    apiMock.get.mockResolvedValue({
      ok: true,
      data: { role: 'student', name: 'Ada Lovelace', access_profile: '' },
    });

    const loaded = await service.load();
    expect(loaded).toEqual({ role: 'student', name: 'Ada Lovelace', access_profile: '' });
    expect(service.current()).toEqual(loaded);
    expect(sessionStorage.getItem('scan2borrow.nav.role')).toBe('student');
  });

  it('returns null when session payload reports ok=false', async () => {
    apiMock.get.mockResolvedValue({ ok: false });
    expect(await service.load()).toBeNull();
    expect(service.current()).toBeNull();
  });

  it('reads csrf meta token and clears stored session state', () => {
    sessionStorage.setItem('scan2borrow.session', 'cached');
    sessionStorage.setItem('scan2borrow.nav.role', 'admin');
    sessionStorage.setItem('scan2borrow.nav.access_profile', 'library_aide');

    expect(service.csrf()).toBe('csrf-abc');
    service.clear();
    expect(service.current()).toBeNull();
    expect(sessionStorage.getItem('scan2borrow.session')).toBeNull();
    expect(sessionStorage.getItem('scan2borrow.nav.role')).toBeNull();
    expect(sessionStorage.getItem('scan2borrow.nav.access_profile')).toBeNull();
  });

  it('resolves dashboard redirect paths for each role and access profile', () => {
    expect(service.homePathFor({ role: 'student' })).toBe('/student/dashboard');
    expect(service.homePathFor({ role: 'teacher' })).toBe('/teacher/dashboard');
    expect(service.homePathFor({ role: 'guest' })).toBe('/guest/dashboard');
    expect(service.homePathFor({ role: 'librarian' })).toBe('/staff/dashboard');
    expect(service.homePathFor({ role: 'admin', access_profile: 'system_admin' })).toBe('/staff/dashboard');
    expect(service.homePathFor({ role: 'admin', access_profile: 'library_aide' })).toBe('/staff/aide/dashboard');
  });
});
