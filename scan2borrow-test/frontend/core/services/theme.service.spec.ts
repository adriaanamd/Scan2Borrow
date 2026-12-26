import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { ThemeService } from '@app/core/services/theme.service';

describe('ThemeService', () => {
  let apiMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };
  let service: ThemeService;
  let doc: Document;

  beforeEach(() => {
    apiMock = {
      get: vi.fn().mockResolvedValue({ ok: true, data: { theme_preference: 'dark' } }),
      post: vi.fn().mockResolvedValue({
        ok: true,
        message: 'Dark mode saved to your account.',
        data: { theme_preference: 'dark' },
      }),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(ThemeService);
    doc = TestBed.inject(DOCUMENT);
    service.reset();
  });

  it('applies dark theme attributes to documentElement', () => {
    service.apply('dark');

    expect(service.theme()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(doc.documentElement.getAttribute('data-bs-theme')).toBe('dark');
  });

  it('persists theme changes via the backend API', async () => {
    const saved = await service.setTheme('dark');

    expect(saved).toBe(true);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/preferences/theme', {
      theme: 'dark',
    });
    expect(service.isDark()).toBe(true);
    expect(service.feedback()).toContain('Dark mode saved');
  });

  it('rolls back theme and surfaces error when save fails', async () => {
    apiMock.post.mockRejectedValueOnce(new Error('Database unavailable'));

    const saved = await service.setTheme('dark');

    expect(saved).toBe(false);
    expect(service.theme()).toBe('light');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(service.error()).toContain('Database unavailable');
  });

  it('loads saved preference from backend', async () => {
    const mode = await service.load();

    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/preferences/theme');
    expect(mode).toBe('dark');
    expect(doc.documentElement.getAttribute('data-bs-theme')).toBe('dark');
  });
});
