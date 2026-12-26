import { routes } from '@app/app.routes';

const REQUIRED_PATHS = [
  '',
  'login',
  'staff/login',
  'register',
  'verify-otp',
  'guest/registration',
  'guest/verify-otp',
  'settings',
  'student/settings',
  'teacher/settings',
  'staff/dashboard',
  'staff/aide/dashboard',
  'staff/books',
  'staff/copy-history',
  'staff/circulation',
  'staff/barcodes/print',
  'staff/students',
  'staff/reservations',
  'staff/renewals',
  'staff/borrower',
  'staff/notify',
  'staff/overdue',
  'staff/reports',
  'staff/guest-requests',
  'student/dashboard',
  'student/search',
  'student/history',
  'student/activity',
  'receipt',
  'teacher/dashboard',
  'teacher/borrow',
  'teacher/history',
  'teacher/activity',
  'guest/dashboard',
  'guest/profile',
  'guest/profile-verify-otp',
  'guest/browse',
  'guest/borrowed',
  'guest/history',
  'guest/borrow-request',
  'guest/return-book',
  'guest/pass',
  'guest/receipt',
  'admin/staff',
  'admin/api-docs',
];

describe('application route table parity', () => {
  it('registers all 45 canonical Scan2Borrow routes', () => {
    const registered = new Set(routes.map((route) => route.path));
    for (const path of REQUIRED_PATHS) {
      expect(registered.has(path), `Missing route: /${path}`).toBe(true);
    }
  });

  it('protects non-public routes with functional canActivate guards', () => {
    const publicPaths = new Set(['', 'login', 'staff/login', 'register', 'verify-otp', 'guest/registration', 'guest/verify-otp', '**']);
    for (const route of routes) {
      if (route.path && !publicPaths.has(route.path)) {
        expect(route.canActivate?.length ?? 0, `Route /${route.path} missing guard`).toBeGreaterThan(0);
      }
    }
  });
});
