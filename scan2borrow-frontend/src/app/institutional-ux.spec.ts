import { INSTITUTIONAL_TOKENS } from './core/theme/institutional-tokens';

describe('institutional design tokens', () => {
  it('defines calm institutional palette, focus ring, spacing, and elevation tokens', () => {
    expect(INSTITUTIONAL_TOKENS.navy).toBe('#102f52');
    expect(INSTITUTIONAL_TOKENS.primary).toBe('#075985');
    expect(INSTITUTIONAL_TOKENS.accent).toBe('#d4a72c');
    expect(INSTITUTIONAL_TOKENS.surfaceSubtle).toBeTruthy();
    expect(INSTITUTIONAL_TOKENS.focusRing).toContain('rgba(');
    expect(INSTITUTIONAL_TOKENS.institutionName).toBe('Binalbagan Catholic College');
  });
});
