import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ThemeService } from '@app/core/services/theme.service';
import { StaffSettingsComponent } from '@app/features/staff/pages/settings/staff-settings.component';

describe('StaffSettingsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaffSettingsComponent],
      providers: [
        provideRouter([]),
        {
          provide: ApiClient,
          useValue: {
            get: vi.fn().mockResolvedValue({ ok: true, data: {} }),
            post: vi.fn().mockResolvedValue({ ok: true, data: { theme_preference: 'dark' } }),
          },
        },
      ],
    }).compileComponents();
    TestBed.inject(ThemeService).reset();
  });

  it('shows Administrator Settings heading for system admin', () => {
    TestBed.inject(SessionService).identity.set({
      role: 'admin',
      access_profile: 'system_admin',
      name: 'Admin User',
    });
    const fixture = TestBed.createComponent(StaffSettingsComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Administrator Settings');
    expect(text).toContain('Dark Mode');
  });

  it('shows Library Aide Settings heading for library aides', () => {
    TestBed.inject(SessionService).identity.set({
      role: 'admin',
      access_profile: 'library_aide',
      name: 'Library Aide',
    });
    const fixture = TestBed.createComponent(StaffSettingsComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Library Aide Settings');
    expect(text).toContain('Dark Mode');
  });
});
