import { INSTITUTIONAL_TOKENS } from '@app/core/theme/institutional-tokens';
import { ICON_PATHS } from '@app/core/utils/icons';

describe('institutional design tokens', () => {
  it('defines calm institutional palette, focus ring, spacing, and elevation tokens', () => {
    expect(INSTITUTIONAL_TOKENS.navy).toBe('#102f52');
    expect(INSTITUTIONAL_TOKENS.primary).toBe('#075985');
    expect(INSTITUTIONAL_TOKENS.accent).toBe('#d4a72c');
    expect(INSTITUTIONAL_TOKENS.surfaceSubtle).toBeTruthy();
    expect(INSTITUTIONAL_TOKENS.focusRing).toContain('rgba(');
    expect(INSTITUTIONAL_TOKENS.institutionName).toBe('Binalbagan Catholic College');
  });

  it('includes crisp SVG icon definitions for all institutional navigation roles', () => {
    const requiredIcons = [
      'dashboard',
      'settings',
      'search',
      'history',
      'clock',
      'books',
      'circulation',
      'users',
      'warning',
      'report',
      'request',
      'staff',
      'docs',
      'bell',
      'pass',
      'logout',
      'login',
      'eye',
      'eye-off',
      'check',
      'inbox',
    ];
    for (const icon of requiredIcons) {
      expect(ICON_PATHS[icon], `Missing SVG icon path for "${icon}"`).toBeTruthy();
    }
  });
});
