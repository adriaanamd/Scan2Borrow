import { appRoutePath, escapeHtml, safePath } from '@app/core/utils/security';

describe('security helpers', () => {
  it('escapes HTML special characters safely', () => {
    expect(escapeHtml('<script>"alert(\'x\')" & more</script>')).toBe(
      '&lt;script&gt;&quot;alert(&#39;x&#39;)&quot; &amp; more&lt;/script&gt;',
    );
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('allows only same-origin absolute paths', () => {
    expect(safePath('/student/dashboard')).toBe('/student/dashboard');
    expect(safePath('/scan2borrow/login')).toBe('/scan2borrow/login');
    expect(safePath('//evil.example')).toBe('#');
    expect(safePath('javascript:alert(1)')).toBe('#');
    expect(safePath('relative/path')).toBe('#');
    expect(safePath(null)).toBe('#');
  });

  it('strips /scan2borrow and /school/scan2borrow prefixes from backend redirects', () => {
    expect(appRoutePath('/school/scan2borrow/student/dashboard')).toBe('/student/dashboard');
    expect(appRoutePath('/scan2borrow/staff/dashboard')).toBe('/staff/dashboard');
    expect(appRoutePath('/teacher/dashboard')).toBe('/teacher/dashboard');
    expect(appRoutePath('//evil.example', '/login')).toBe('/login');
  });
});
