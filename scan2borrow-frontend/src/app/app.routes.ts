import { Routes } from '@angular/router';
import { publicOnlyGuard, roleGuard } from './core/auth/session.guard';

const guestGuard = roleGuard(['guest']);
const studentGuard = roleGuard(['student']);
const teacherGuard = roleGuard(['teacher']);
const borrowerGuard = roleGuard(['student', 'teacher']);
const staffGuard = roleGuard(['admin', 'librarian']);
const aideGuard = roleGuard(['admin'], 'library_aide');
const systemAdminGuard = roleGuard(['admin'], 'system_admin');

export const routes: Routes = [
  // Public auth routes
  {
    path: '',
    pathMatch: 'full',
    canActivate: [publicOnlyGuard],
    loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Student Login | Scan2Borrow',
  },
  {
    path: 'login',
    canActivate: [publicOnlyGuard],
    loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Student Login | Scan2Borrow',
  },
  {
    path: 'staff/login',
    canActivate: [publicOnlyGuard],
    loadComponent: () => import('./features/auth/pages/staff-login/staff-login.component').then((m) => m.StaffLoginComponent),
    title: 'Staff Login | Scan2Borrow',
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/pages/register/register.component').then((m) => m.RegisterComponent),
    title: 'Register | Scan2Borrow',
  },
  {
    path: 'verify-otp',
    loadComponent: () => import('./features/auth/pages/otp/otp.component').then((m) => m.OtpComponent),
    title: 'Verify OTP | Scan2Borrow',
  },
  {
    path: 'guest/registration',
    loadComponent: () => import('./features/auth/pages/guest-registration/guest-registration.component').then((m) => m.GuestRegistrationComponent),
    title: 'Guest Registration | Scan2Borrow',
  },
  {
    path: 'guest/verify-otp',
    loadComponent: () => import('./features/auth/pages/guest-otp/guest-otp.component').then((m) => m.GuestOtpComponent),
    title: 'Verify Guest OTP | Scan2Borrow',
  },

  // Shared borrower receipt & settings
  {
    path: 'settings',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/profile/guest-profile.component').then((m) => m.GuestProfileComponent),
    title: 'Settings | Scan2Borrow',
  },
  {
    path: 'receipt',
    canActivate: [borrowerGuard],
    loadComponent: () => import('./features/student/pages/receipt/receipt.component').then((m) => m.ReceiptComponent),
    title: 'Borrowing Receipt | Scan2Borrow',
  },

  // Student routes
  {
    path: 'student/dashboard',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/pages/dashboard/student-dashboard.component').then((m) => m.StudentDashboardComponent),
    title: 'My Dashboard | Scan2Borrow',
  },
  {
    path: 'student/search',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/pages/search/student-search.component').then((m) => m.StudentSearchComponent),
    title: 'Search Books | Scan2Borrow',
  },
  {
    path: 'student/history',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/pages/history/student-history.component').then((m) => m.StudentHistoryComponent),
    title: 'My History | Scan2Borrow',
  },
  {
    path: 'student/activity',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/pages/activity/student-activity.component').then((m) => m.StudentActivityComponent),
    title: 'Activity Logs | Scan2Borrow',
  },
  {
    path: 'student/settings',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/pages/settings/student-settings.component').then((m) => m.StudentSettingsComponent),
    title: 'Settings | Scan2Borrow',
  },

  // Teacher routes
  {
    path: 'teacher/dashboard',
    canActivate: [teacherGuard],
    loadComponent: () => import('./features/teacher/pages/dashboard/teacher-dashboard.component').then((m) => m.TeacherDashboardComponent),
    title: 'My Dashboard | Scan2Borrow',
  },
  {
    path: 'teacher/borrow',
    canActivate: [teacherGuard],
    loadComponent: () => import('./features/teacher/pages/borrow/teacher-borrow.component').then((m) => m.TeacherBorrowComponent),
    title: 'Borrow Books | Scan2Borrow',
  },
  {
    path: 'teacher/history',
    canActivate: [teacherGuard],
    loadComponent: () => import('./features/teacher/pages/history/teacher-history.component').then((m) => m.TeacherHistoryComponent),
    title: 'Borrowing History | Scan2Borrow',
  },
  {
    path: 'teacher/activity',
    canActivate: [teacherGuard],
    loadComponent: () => import('./features/teacher/pages/activity/teacher-activity.component').then((m) => m.TeacherActivityComponent),
    title: 'Activity Logs | Scan2Borrow',
  },
  {
    path: 'teacher/settings',
    canActivate: [teacherGuard],
    loadComponent: () => import('./features/teacher/pages/settings/teacher-settings.component').then((m) => m.TeacherSettingsComponent),
    title: 'Settings | Scan2Borrow',
  },

  // Guest routes
  {
    path: 'guest/dashboard',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/dashboard/guest-dashboard.component').then((m) => m.GuestDashboardComponent),
    title: 'My Dashboard | Scan2Borrow',
  },
  {
    path: 'guest/profile',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/profile/guest-profile.component').then((m) => m.GuestProfileComponent),
    title: 'Guest Profile | Scan2Borrow',
  },
  {
    path: 'guest/profile-verify-otp',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/profile-otp/profile-otp.component').then((m) => m.ProfileOtpComponent),
    title: 'Verify New Mobile Number | Scan2Borrow',
  },
  {
    path: 'guest/browse',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/browse/guest-browse.component').then((m) => m.GuestBrowseComponent),
    title: 'Browse Books | Scan2Borrow',
  },
  {
    path: 'guest/borrowed',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/borrowed/guest-borrowed.component').then((m) => m.GuestBorrowedComponent),
    title: 'Borrowed Books | Scan2Borrow',
  },
  {
    path: 'guest/history',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/history/guest-history.component').then((m) => m.GuestHistoryComponent),
    title: 'Borrowing History | Scan2Borrow',
  },
  {
    path: 'guest/borrow-request',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/borrow-request/guest-borrow-request.component').then((m) => m.GuestBorrowRequestComponent),
    title: 'Request Borrow | Scan2Borrow',
  },
  {
    path: 'guest/return-book',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/return/guest-return.component').then((m) => m.GuestReturnComponent),
    title: 'Return a Book | Scan2Borrow',
  },
  {
    path: 'guest/pass',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/pass/guest-pass.component').then((m) => m.GuestPassComponent),
    title: 'Government ID | Scan2Borrow',
  },
  {
    path: 'guest/receipt',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/guest/pages/receipt/guest-receipt.component').then((m) => m.GuestReceiptComponent),
    title: 'Visitor Receipt | Scan2Borrow',
  },

  // Staff routes
  {
    path: 'staff/dashboard',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/dashboard/staff-dashboard.component').then((m) => m.StaffDashboardComponent),
    title: 'Dashboard | Scan2Borrow',
  },
  {
    path: 'staff/aide/dashboard',
    canActivate: [aideGuard],
    loadComponent: () => import('./features/staff/pages/aide-dashboard/aide-dashboard.component').then((m) => m.AideDashboardComponent),
    title: 'Library Aide Desk | Scan2Borrow',
  },
  {
    path: 'staff/books',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/inventory/staff-inventory.component').then((m) => m.StaffInventoryComponent),
    title: 'Book Inventory | Scan2Borrow',
  },
  {
    path: 'staff/copy-history',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/copy-history/copy-history.component').then((m) => m.CopyHistoryComponent),
    title: 'Copy History | Scan2Borrow',
  },
  {
    path: 'staff/circulation',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/circulation/staff-circulation.component').then((m) => m.StaffCirculationComponent),
    title: 'Circulation | Scan2Borrow',
  },
  {
    path: 'staff/barcodes/print',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/barcodes/barcodes.component').then((m) => m.BarcodesComponent),
    title: 'Printable Barcodes | Scan2Borrow',
  },
  {
    path: 'staff/students',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/borrowers/borrowers.component').then((m) => m.BorrowersComponent),
    title: 'Borrowers | Scan2Borrow',
  },
  {
    path: 'staff/reservations',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/reservations/staff-reservations.component').then((m) => m.StaffReservationsComponent),
    title: 'Reservations | Scan2Borrow',
  },
  {
    path: 'staff/renewals',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/renewals/staff-renewals.component').then((m) => m.StaffRenewalsComponent),
    title: 'Renewals | Scan2Borrow',
  },
  {
    path: 'staff/borrower',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/borrower-detail/borrower-detail.component').then((m) => m.BorrowerDetailComponent),
    title: 'Borrower Details | Scan2Borrow',
  },
  {
    path: 'staff/notify',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/notify/notify.component').then((m) => m.NotifyComponent),
    title: 'Notifications | Scan2Borrow',
  },
  {
    path: 'staff/overdue',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/overdue/overdue.component').then((m) => m.OverdueComponent),
    title: 'Overdue | Scan2Borrow',
  },
  {
    path: 'staff/reports',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/reports/reports.component').then((m) => m.ReportsComponent),
    title: 'Reports | Scan2Borrow',
  },
  {
    path: 'staff/guest-requests',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/guest-requests/guest-requests.component').then((m) => m.GuestRequestsComponent),
    title: 'Guest Requests | Scan2Borrow',
  },
  {
    path: 'staff/settings',
    canActivate: [staffGuard],
    loadComponent: () => import('./features/staff/pages/settings/staff-settings.component').then((m) => m.StaffSettingsComponent),
    title: 'Settings | Scan2Borrow',
  },

  // System Admin routes
  {
    path: 'admin/staff',
    canActivate: [systemAdminGuard],
    loadComponent: () => import('./features/staff/pages/admin-staff/admin-staff.component').then((m) => m.AdminStaffComponent),
    title: 'Staff Management | Scan2Borrow',
  },
  {
    path: 'admin/api-docs',
    canActivate: [systemAdminGuard],
    loadComponent: () => import('./features/staff/pages/api-docs/api-docs.component').then((m) => m.ApiDocsComponent),
    title: 'Developer | Scan2Borrow',
  },

  { path: '**', redirectTo: 'login' },
];
