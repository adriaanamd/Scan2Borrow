const APPLICATION_PATH = '/scan2borrow';

export function resolveMediaUrl(value: unknown): string {
  if (value === null || value === undefined) return '';

  const normalized = String(value).trim().replace(/\\/g, '/');
  if (!normalized) return '';

  if (/^(data:image\/|blob:|https?:\/\/|\/\/)/i.test(normalized)) {
    return normalized;
  }

  const uploadMarker = '/uploads/';
  const uploadIndex = normalized.toLowerCase().indexOf(uploadMarker);
  if (uploadIndex >= 0) {
    return `${APPLICATION_PATH}${normalized.slice(uploadIndex)}`;
  }
  if (normalized.toLowerCase().startsWith('uploads/')) {
    return `${APPLICATION_PATH}/${normalized}`;
  }
  if (normalized.toLowerCase().startsWith('/scan2borrow/')) {
    return normalized;
  }
  if (normalized.toLowerCase().startsWith('frontend/')) {
    return `${APPLICATION_PATH}/${normalized}`;
  }

  return normalized.startsWith('/') ? normalized : `${APPLICATION_PATH}/${normalized}`;
}
