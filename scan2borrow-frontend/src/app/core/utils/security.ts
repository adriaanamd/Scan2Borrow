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
