import { resolveMediaUrl } from '@app/core/utils/media';
import { ICON_PATHS, iconForHref, iconForLabel } from '@app/core/utils/icons';
import { SCANNER_LIBRARY_URL, normalizeBarcode } from '@app/core/utils/scanner';

describe('media helper', () => {
  it('resolves upload paths, data URLs, absolute URLs, and relative paths', () => {
    expect(resolveMediaUrl('')).toBe('');
    expect(resolveMediaUrl(null)).toBe('');
    expect(resolveMediaUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(resolveMediaUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(resolveMediaUrl('uploads/books/1.jpg')).toBe('/scan2borrow/uploads/books/1.jpg');
    expect(resolveMediaUrl('C:\\xampp\\htdocs\\scan2borrow\\uploads\\a.jpg')).toBe('/scan2borrow/uploads/a.jpg');
    expect(resolveMediaUrl('/scan2borrow/public/logo.png')).toBe('/scan2borrow/public/logo.png');
    expect(resolveMediaUrl('frontend/assets/a.png')).toBe('/scan2borrow/frontend/assets/a.png');
    expect(resolveMediaUrl('public/logo.png')).toBe('/scan2borrow/public/logo.png');
  });
});

describe('icons helper', () => {
  it('provides SVG paths and maps hrefs and labels to icon names', () => {
    expect(ICON_PATHS['dashboard']).toContain('rect');
    expect(ICON_PATHS['books']).toContain('path');
    expect(iconForHref('/scan2borrow/logout')).toBe('logout');
    expect(iconForHref('/student/settings')).toBe('settings');
    expect(iconForHref('/staff/books')).toBe('books');
    expect(iconForHref('/staff/overdue')).toBe('warning');
    expect(iconForHref('/admin/staff')).toBe('staff');
    expect(iconForLabel('Overdue books')).toBe('warning');
    expect(iconForLabel('Available titles')).toBe('check');
    expect(iconForLabel('Total borrowers')).toBe('users');
  });
});

describe('scanner helper', () => {
  it('exposes the html5-qrcode CDN URL and trims scanned barcodes', () => {
    expect(SCANNER_LIBRARY_URL).toContain('html5-qrcode@2.3.8');
    expect(normalizeBarcode('  BC-12345 \n')).toBe('BC-12345');
    expect(normalizeBarcode(null)).toBe('');
  });
});
