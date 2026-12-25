const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPE_MAP[character] || character);
}

export function safePath(path: unknown): string {
  const value = String(path ?? '');
  return value.startsWith('/') && !value.startsWith('//') ? value : '#';
}

export function appRoutePath(redirect: unknown, fallback = '/'): string {
  const raw = String(redirect ?? '').trim();
  if (!raw.startsWith('/') || raw.startsWith('//')) return fallback;
  const stripped = raw.replace(/^\/(?:school\/)?scan2borrow(?=\/|$)/i, '');
  return stripped || '/';
}
