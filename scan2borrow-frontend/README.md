# Scan2Borrow Angular Frontend

Standalone **Angular 22** frontend replicating the UI/UX, stylesheets, routes, and backend API contracts of `scan2borrow-frontend-vanilla` 1:1. Built strictly test-driven with **Vitest 5** and `@angular/build:unit-test`.

## Architecture

```text
src/
  styles/                   All 23 preserved stylesheets from scan2borrow-frontend-vanilla
  styles.css                Global stylesheet entry importing design tokens and feature CSS
  app/
    core/
      api/                  ApiError and CSRF-aware ApiClient (form-urlencoded + FormData)
      auth/                 Signal-based SessionService and functional route guards
      layout/               AppShellComponent (responsive sidebar drawer + borrower notifications)
      models/               BulkBorrowCart
      services/             Toast, Modal, Confirmation, Notification, Renewal, Reservation services
      utils/                formatters, security, dom, media, icons, scanner helpers
    shared/components/      AuthBrand, AppNavbar, ToastHost, LoadingState, EmptyState,
                            DataTable, ConfirmModal, ActivityTimeline, BarcodeScanner,
                            CameraCapture, RenewalModal, ReservationQueue
    features/
      auth/                 Login, StaffLogin, Register, OTP, GuestRegistration, GuestOTP, ProfileOTP
      student/              Dashboard, Search (w/ recommendations), Activity, History, Receipt, Settings
      teacher/              Dashboard, Borrow, Activity, History, Settings, TeacherBorrowModal
      guest/                Dashboard, Browse, Borrowed, History, BorrowRequest, Return, Pass, Profile, Receipt
      staff/                Dashboard, AideDashboard, Inventory, CopyHistory, Barcodes, Circulation,
                            Borrowers, BorrowerDetail, Reservations, Renewals, GuestRequests,
                            Overdue, Notify, Reports, AdminStaff, ApiDocs + OverviewChart,
                            BookDrawer, CopyPanel, BorrowerLookupModal
    app.routes.ts           All 45 lazy-loaded canonical routes with role/access-profile guards
```

## Commands

```bash
npm install
npm start          # Dev server
npm test -- --watch=false   # Run full Vitest suite (82 spec files / 119 tests)
npm run build      # Production build (dist/scan2borrow-frontend)
```

## Verification Summary

- **Tests:** 85 test files passed, 129 tests passed (Vitest 5 + jsdom)
- **Production build:** `ng build --configuration production` — 0 errors, 0 warnings (`436.38 kB` initial raw / `96.54 kB` estimated transfer)
- **Route parity:** All 45 canonical routes from `PageRouteTable.php` wired and lazy-loaded
- **Stylesheet parity:** All 23 stylesheets imported plus `src/styles/institutional.css` enhancement layer with preserved CSS custom properties (`--primary`, `--navy`, `--accent`, `--app-bg`), tabular numerals, skip-to-content link, focus rings, semantic badges, and print rules

## Institutional UI/UX Upgrades

- **Design system & tokens:** `src/app/core/theme/institutional-tokens.ts` and `src/styles/institutional.css` (Binalbagan Catholic College institutional chrome, skip-link, focus rings, tabular numerals, print stylesheet)
- **Monochrome SVG iconography:** `UiIconComponent` replaces emoji glyphs across navigation, KPI cards, auth forms, toasts, and empty states
- **Semantic status badges:** `StatusBadgeComponent` provides WCAG-contrast dot badges across dashboards, catalog search, history, inventory, and staff queues
- **Accessibility:** Skip-to-content link (`#main-content`), `aria-current="page"` and `aria-current="step"`, `aria-live="polite"` feedback regions, high-contrast modal close controls, and staff password visibility toggle
- **Operational clarity:** Clickable staff/aide KPI cards, live catalog/history/inventory filtering with result counts and clear actions, circulation queue count badge with clear queue control, and consistent `LoadingStateComponent` / `EmptyStateComponent` surfaces
