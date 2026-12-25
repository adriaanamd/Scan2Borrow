export const SCANNER_LIBRARY_URL =
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';

export function normalizeBarcode(value: unknown): string {
  return String(value ?? '').trim();
}
