import { routes } from '@app/app.routes';

describe('Scan2Borrow Angular architecture parity', () => {
  it('has no duplicate route paths', () => {
    const seen = new Set<string>();
    for (const route of routes) {
      const path = route.path ?? '';
      expect(seen.has(path), `Duplicate route path: /${path}`).toBe(false);
      seen.add(path);
    }
  });

  it('lazy-loads every page route for lean initial bundle delivery', () => {
    for (const route of routes) {
      if (route.path === '**') continue;
      expect(typeof route.loadComponent, `Route /${route.path} should use loadComponent`).toBe('function');
    }
  });

  it('assigns explicit page titles to every route', () => {
    for (const route of routes) {
      if (route.path === '**') continue;
      expect(String(route.title || ''), `Route /${route.path} missing title`).toContain('Scan2Borrow');
    }
  });
});
