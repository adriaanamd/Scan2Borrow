import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { ThemeService } from '@app/core/services/theme.service';
import { ThemeToggleCardComponent } from '@app/shared/components/theme-toggle-card/theme-toggle-card.component';

describe('ThemeToggleCardComponent', () => {
  let apiMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    apiMock = {
      get: vi.fn().mockResolvedValue({ ok: true, data: { theme_preference: 'light' } }),
      post: vi.fn().mockResolvedValue({
        ok: true,
        message: 'Dark mode saved to your account.',
        data: { theme_preference: 'dark' },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [ThemeToggleCardComponent],
      providers: [{ provide: ApiClient, useValue: apiMock }],
    }).compileComponents();
    TestBed.inject(ThemeService).reset();
  });

  it('renders an accessible dark mode switch and saves on click', async () => {
    const fixture = TestBed.createComponent(ThemeToggleCardComponent);
    fixture.detectChanges();

    const toggle = (fixture.nativeElement as HTMLElement).querySelector(
      'button[data-theme-toggle="true"]',
    ) as HTMLButtonElement;
    expect(toggle.getAttribute('role')).toBe('switch');
    expect(toggle.getAttribute('aria-checked')).toBe('false');

    toggle.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/preferences/theme', {
      theme: 'dark',
    });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dark mode saved');
  });
});
