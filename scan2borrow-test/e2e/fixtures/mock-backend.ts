import { createHash } from 'node:crypto';
import type { Page, Route } from '@playwright/test';

export const E2E_IS_LIVE = process.env.E2E_LIVE === '1';

export const TEST_OTP = '123456';
export const TEST_CSRF = 'e2e-csrf-token';

export interface MockUser {
  id: number;
  barcode: string;
  firstname: string;
  lastname: string;
  role: 'student' | 'teacher' | 'guest' | 'librarian' | 'admin';
  access_profile?: 'system_admin' | 'library_aide';
  course?: string;
  year_level?: string;
  email?: string;
  contact_no?: string;
  password?: string;
  department?: string;
  position?: string;
}

export interface MockBook {
  id: number;
  title: string;
  author: string;
  isbn: string;
  category_name: string;
  floor_no: string;
  shelf_no: string;
  quantity: number;
  available_quantity: number;
  borrowed_quantity: number;
  reserved_quantity: number;
  barcode: string;
  keywords: string;
  status: 'Available' | 'Borrowed' | 'Reserved';
}

export interface MockLoan {
  id: number;
  transaction_code: string;
  user_id: number;
  borrower: string;
  id_barcode: string;
  book_id: number;
  title: string;
  author: string;
  book_barcode: string;
  book_count: number;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: 'Pending' | 'Borrowed' | 'Returned' | 'Overdue' | 'Rejected';
  return_requested: boolean;
  return_status: 'none' | 'pending' | 'approved' | 'rejected';
  renewal_count: number;
  fine_amount: number;
}

export interface MockHold {
  id: number;
  title_id: number;
  user_id: number;
  title: string;
  author: string;
  borrower_name: string;
  queue_position: number;
  status: 'queued' | 'offered' | 'claimed' | 'fulfilled' | 'cancelled';
  status_label: string;
  hold_expires_at?: string;
}

export interface MockRenewal {
  id: number;
  loan_id: number;
  user_id: number;
  title: string;
  borrower_name: string;
  old_due_date: string;
  requested_due_date: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface MockBackupEntry {
  id: string;
  filename: string;
  created_at: string;
  created_by: number;
  size_bytes: number;
  checksum: string;
  total_rows: number;
  table_count: number;
  row_counts: Record<string, number>;
  raw_json: string;
}

export interface MockBackendState {
  currentUser: MockUser | null;
  pendingRegistration: (Omit<MockUser, 'id'> & { otp: string; channel: string }) | null;
  users: MockUser[];
  courses: string[];
  books: MockBook[];
  loans: MockLoan[];
  holds: MockHold[];
  renewals: MockRenewal[];
  backups: MockBackupEntry[];
  searchHistory: string[];
  nextId: {
    user: number;
    loan: number;
    hold: number;
    renewal: number;
    backup: number;
  };
}

function addDays(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createSeedState(): MockBackendState {
  const today = todayIso();
  return {
    currentUser: null,
    pendingRegistration: null,
    courses: ['BSIT', 'BSED', 'BSBA', 'BSHM'],
    users: [
      {
        id: 1,
        barcode: '2024001',
        firstname: 'Maria',
        lastname: 'Santos',
        role: 'student',
        course: 'BSIT',
        year_level: '3',
        email: 'maria.santos@bcc.edu.ph',
        contact_no: '09170000001',
      },
      {
        id: 2,
        barcode: '2024002',
        firstname: 'Juan',
        lastname: 'Dela Cruz',
        role: 'student',
        course: 'BSED',
        year_level: '2',
        email: 'juan.delacruz@bcc.edu.ph',
        contact_no: '09170000002',
      },
      {
        id: 3,
        barcode: 'TCH001',
        firstname: 'Elena',
        lastname: 'Reyes',
        role: 'teacher',
        department: 'CABAIT',
        position: 'College Teacher',
        email: 'elena.reyes@bcc.edu.ph',
        contact_no: '09170000003',
      },
      {
        id: 4,
        barcode: 'ADMIN001',
        firstname: 'System',
        lastname: 'Admin',
        role: 'admin',
        access_profile: 'system_admin',
        password: 'admin123',
      },
      {
        id: 5,
        barcode: 'LIBRARY001',
        firstname: 'Library',
        lastname: 'Aide',
        role: 'admin',
        access_profile: 'library_aide',
        password: 'library123',
      },
      {
        id: 6,
        barcode: 'LIB001',
        firstname: 'Head',
        lastname: 'Librarian',
        role: 'librarian',
        password: 'lib123',
      },
    ],
    books: [
      {
        id: 1,
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        isbn: '9780134494166',
        category_name: 'Computer Science',
        floor_no: '2',
        shelf_no: 'A1',
        quantity: 2,
        available_quantity: 2,
        borrowed_quantity: 0,
        reserved_quantity: 0,
        barcode: 'BK-1001-01',
        keywords: 'architecture, software, design',
        status: 'Available',
      },
      {
        id: 2,
        title: 'Discrete Mathematics',
        author: 'Kenneth Rosen',
        isbn: '9781259676512',
        category_name: 'Mathematics',
        floor_no: '2',
        shelf_no: 'B2',
        quantity: 2,
        available_quantity: 1,
        borrowed_quantity: 1,
        reserved_quantity: 0,
        barcode: 'BK-2001-01',
        keywords: 'math, logic, proofs',
        status: 'Available',
      },
      {
        id: 3,
        title: 'Compilers: Principles',
        author: 'Alfred V. Aho',
        isbn: '9780321486813',
        category_name: 'Computer Science',
        floor_no: '3',
        shelf_no: 'C4',
        quantity: 1,
        available_quantity: 0,
        borrowed_quantity: 1,
        reserved_quantity: 0,
        barcode: 'BK-3001-01',
        keywords: 'compilers, dragon, parsing',
        status: 'Borrowed',
      },
    ],
    loans: [
      {
        id: 100,
        transaction_code: 'TXN-SEED-100',
        user_id: 1,
        borrower: 'Maria Santos',
        id_barcode: '2024001',
        book_id: 2,
        title: 'Discrete Mathematics',
        author: 'Kenneth Rosen',
        book_barcode: 'BK-2001-02',
        book_count: 1,
        borrow_date: addDays(today, -3),
        due_date: addDays(today, 4),
        return_date: null,
        status: 'Borrowed',
        return_requested: false,
        return_status: 'none',
        renewal_count: 0,
        fine_amount: 0,
      },
      {
        id: 101,
        transaction_code: 'TXN-SEED-101',
        user_id: 2,
        borrower: 'Juan Dela Cruz',
        id_barcode: '2024002',
        book_id: 3,
        title: 'Compilers: Principles',
        author: 'Alfred V. Aho',
        book_barcode: 'BK-3001-01',
        book_count: 1,
        borrow_date: addDays(today, -12),
        due_date: addDays(today, -2),
        return_date: null,
        status: 'Overdue',
        return_requested: false,
        return_status: 'none',
        renewal_count: 1,
        fine_amount: 10,
      },
    ],
    holds: [],
    renewals: [],
    backups: [],
    searchHistory: [],
    nextId: { user: 10, loan: 200, hold: 1, renewal: 1, backup: 1 },
  };
}

function homePathFor(user: MockUser): string {
  if (user.role === 'student') return '/student/dashboard';
  if (user.role === 'teacher') return '/teacher/dashboard';
  if (user.role === 'guest') return '/guest/dashboard';
  if (user.role === 'admin' && user.access_profile === 'library_aide') {
    return '/staff/aide/dashboard';
  }
  return '/staff/dashboard';
}

function parseBody(route: Route): URLSearchParams {
  const req = route.request();
  const raw = req.postData() || '';
  const ct = (req.headers()['content-type'] || '').toLowerCase();
  if (ct.includes('application/json')) {
    const params = new URLSearchParams();
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined && v !== null) params.set(k, String(v));
      }
    } catch {
      // ignore invalid JSON
    }
    return params;
  }
  return new URLSearchParams(raw);
}

function fulfillJson(route: Route, status: number, body: unknown): Promise<void> {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

function buildReport(state: MockBackendState, type: string, category: string) {
  const filterByCat = (bookId: number) => {
    if (!category) return true;
    const book = state.books.find((b) => b.id === bookId);
    return book?.category_name === category;
  };

  if (type === 'inventory') {
    const rows = state.books
      .filter((b) => !category || b.category_name === category)
      .map((b) => [b.barcode, b.title, b.author, b.category_name, b.quantity, b.available_quantity, b.status]);
    return {
      label: 'Inventory Status',
      headers: ['Barcode', 'Title', 'Author', 'Category', 'Total', 'Available', 'Status'],
      data: rows,
    };
  }

  const labelMap: Record<string, string> = {
    borrowed: 'Borrowed Books',
    returned: 'Returned Books',
    overdue: 'Overdue Books',
  };

  const loans = state.loans.filter((loan) => {
    if (!filterByCat(loan.book_id)) return false;
    if (type === 'returned') return loan.status === 'Returned';
    if (type === 'overdue') return loan.status === 'Overdue';
    return loan.status === 'Borrowed' || loan.status === 'Pending' || loan.status === 'Overdue';
  });

  return {
    label: labelMap[type] || 'Borrowed Books',
    headers: ['Code', 'Borrower', 'ID', 'Book', 'Quantity', 'Borrowed', 'Due', 'Returned', 'Status', 'Fine'],
    data: loans.map((l) => [
      l.transaction_code,
      l.borrower,
      l.id_barcode,
      l.title,
      l.book_count,
      l.borrow_date,
      l.due_date,
      l.return_date || '',
      l.status,
      l.fine_amount.toFixed(2),
    ]),
  };
}

function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

function recalcBook(state: MockBackendState, book: MockBook): void {
  const activeLoans = state.loans.filter(
    (l) => l.book_id === book.id && (l.status === 'Borrowed' || l.status === 'Overdue'),
  ).length;
  book.borrowed_quantity = activeLoans;
  book.available_quantity = Math.max(0, book.quantity - activeLoans - book.reserved_quantity);
  book.status = book.available_quantity > 0 ? 'Available' : 'Borrowed';
}

function isStaff(user: MockUser | null): boolean {
  return !!user && (user.role === 'admin' || user.role === 'librarian');
}

function isSystemAdmin(user: MockUser | null): boolean {
  return !!user && user.role === 'admin' && user.access_profile === 'system_admin';
}

export async function installMockBackend(page: Page, initial?: MockBackendState): Promise<MockBackendState> {
  const state = initial ?? createSeedState();

  // Prevent slow/failed external CDN calls (Bootstrap/Google Fonts) in offline CI sandboxes.
  // Supply minimal Bootstrap modal/utility rules so fixed modals render above page layout offline.
  await page.route(/^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//, (route) => {
    const url = route.request().url();
    if (url.endsWith('.js')) {
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    const css = url.includes('bootstrap')
      ? `
        .d-none { display: none !important; }
        .d-block { display: block !important; }
        .d-flex { display: flex !important; }
        .modal { position: fixed; inset: 0; z-index: 1080; overflow-y: auto; }
        .modal-dialog { position: relative; max-width: 540px; margin: 2rem auto; padding: 1rem; }
        .modal-dialog.modal-lg { max-width: 800px; }
        .modal-content { background: #fff; border-radius: 12px; padding: 1rem; }
        .visually-hidden { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
      `
      : '';
    return route.fulfill({ status: 200, contentType: 'text/css', body: css });
  });

  await page.route('**/scan2borrow/logout**', async (route) => {
    state.currentUser = null;
    await route.fulfill({
      status: 302,
      headers: { Location: '/login' },
      body: '',
    });
  });

  await page.route('**/scan2borrow/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method().toUpperCase();
    const body = method === 'POST' ? parseBody(route) : new URLSearchParams();

    // --- Public endpoints ---
    if (pathname === '/scan2borrow/api/courses' && method === 'GET') {
      return fulfillJson(route, 200, {
        ok: true,
        data: { courses: state.courses.map((name, i) => ({ id: i + 1, name })) },
      });
    }

    if (pathname === '/scan2borrow/api/auth/session' && method === 'GET') {
      if (!state.currentUser) {
        return fulfillJson(route, 200, {
          ok: true,
          data: { authenticated: false, csrf: TEST_CSRF },
        });
      }
      const u = state.currentUser;
      return fulfillJson(route, 200, {
        ok: true,
        data: {
          authenticated: true,
          csrf: TEST_CSRF,
          user_id: u.id,
          role: u.role,
          access_profile: u.access_profile,
          barcode: u.barcode,
          name: `${u.firstname} ${u.lastname}`.trim(),
        },
      });
    }

    if (pathname === '/scan2borrow/api/auth/register' && method === 'POST') {
      const barcode = (body.get('barcode') || '').trim();
      const firstname = (body.get('firstname') || '').trim();
      const lastname = (body.get('lastname') || '').trim();
      const role = (body.get('role') || 'student') as 'student' | 'teacher';
      const channel = body.get('otp_channel') || 'email';
      const email = (body.get('email') || '').trim();
      const contactNo = (body.get('contact_no') || '').trim();

      if (!barcode || !firstname || !lastname) {
        return fulfillJson(route, 422, { ok: false, errors: ['Please complete all required fields.'] });
      }
      if (state.users.some((u) => u.barcode === barcode)) {
        return fulfillJson(route, 409, { ok: false, errors: ['School ID barcode is already registered.'] });
      }

      state.pendingRegistration = {
        barcode,
        firstname,
        lastname,
        role,
        course: body.get('course') || undefined,
        year_level: body.get('year_level') || undefined,
        email: email || undefined,
        contact_no: contactNo || undefined,
        channel,
        otp: TEST_OTP,
      };

      return fulfillJson(route, 200, {
        ok: true,
        message: 'OTP sent.',
        data: { channel, expires_in: 60 },
      });
    }

    if (pathname === '/scan2borrow/api/auth/otp' && method === 'POST') {
      const code = (body.get('otp') || '').trim();
      if (!state.pendingRegistration || code !== state.pendingRegistration.otp) {
        return fulfillJson(route, 422, { ok: false, errors: ['Invalid or expired OTP code.'] });
      }
      const { otp: _otp, channel: _ch, ...userFields } = state.pendingRegistration;
      const newUser: MockUser = { id: state.nextId.user++, ...userFields };
      state.users.push(newUser);
      state.currentUser = newUser;
      state.pendingRegistration = null;
      return fulfillJson(route, 200, {
        ok: true,
        data: { redirect: homePathFor(newUser), user_id: newUser.id },
      });
    }

    if (pathname === '/scan2borrow/api/auth/otp/resend' && method === 'POST') {
      if (!state.pendingRegistration) {
        return fulfillJson(route, 400, { ok: false, errors: ['No pending registration.'] });
      }
      return fulfillJson(route, 200, { ok: true, message: 'A new OTP code has been sent.' });
    }

    if (pathname === '/scan2borrow/api/auth/borrower/login' && method === 'POST') {
      const barcode = (body.get('barcode') || '').trim();
      const user = state.users.find(
        (u) => u.barcode === barcode && (u.role === 'student' || u.role === 'teacher'),
      );
      if (!user) {
        return fulfillJson(route, 401, { ok: false, errors: ['Invalid ID barcode.'] });
      }
      state.currentUser = user;
      return fulfillJson(route, 200, {
        ok: true,
        data: { redirect: homePathFor(user), role: user.role, user_id: user.id },
      });
    }

    if (pathname === '/scan2borrow/api/auth/staff/login' && method === 'POST') {
      const barcode = (body.get('barcode') || '').trim();
      const password = body.get('password') || '';
      const user = state.users.find(
        (u) => u.barcode === barcode && u.password === password && (u.role === 'admin' || u.role === 'librarian'),
      );
      if (!user) {
        return fulfillJson(route, 401, { ok: false, errors: ['Invalid staff credentials.'] });
      }
      state.currentUser = user;
      return fulfillJson(route, 200, {
        ok: true,
        data: { redirect: homePathFor(user), role: user.role, access_profile: user.access_profile },
      });
    }

    // --- Borrower endpoints (student / teacher) ---
    const borrowerMatch = pathname.match(/^\/scan2borrow\/api\/(student|teacher)\/(.+)$/);
    if (borrowerMatch) {
      const scope = borrowerMatch[1];
      const sub = borrowerMatch[2];
      if (!state.currentUser || state.currentUser.role !== scope) {
        return fulfillJson(route, state.currentUser ? 403 : 401, { ok: false, errors: ['Unauthorized.'] });
      }
      const user = state.currentUser;

      if (sub === 'dashboard' && method === 'GET') {
        const myLoans = state.loans.filter((l) => l.user_id === user.id && l.status !== 'Returned' && l.status !== 'Rejected');
        const active = myLoans.filter((l) => l.status === 'Borrowed' || l.status === 'Overdue');
        const overdue = myLoans.filter((l) => l.status === 'Overdue');
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            user: {
              ...user,
              name: `${user.firstname} ${user.lastname}`,
            },
            stats: {
              active: active.length,
              overdue: overdue.length,
              fines: myLoans.reduce((sum, l) => sum + l.fine_amount, 0),
              on_time_rate: 100,
            },
            current_loans: myLoans,
            active_loans: active,
          },
        });
      }

      if (sub === 'dashboard' && method === 'POST') {
        const action = body.get('action') || '';
        if (action === 'borrow') {
          const bookBarcode = (body.get('book_barcode') || '').trim();
          const book = state.books.find((b) => b.barcode === bookBarcode || String(b.id) === bookBarcode);
          if (!book) {
            return fulfillJson(route, 404, { ok: false, errors: ['Book not found.'] });
          }
          if (book.available_quantity < 1) {
            return fulfillJson(route, 422, { ok: false, errors: ['No available copies of this book.'] });
          }
          const today = todayIso();
          const loan: MockLoan = {
            id: state.nextId.loan++,
            transaction_code: `TXN-${state.nextId.loan}`,
            user_id: user.id,
            borrower: `${user.firstname} ${user.lastname}`,
            id_barcode: user.barcode,
            book_id: book.id,
            title: book.title,
            author: book.author,
            book_barcode: book.barcode,
            book_count: 1,
            borrow_date: today,
            due_date: body.get('due_date') || addDays(today, 7),
            return_date: null,
            status: 'Pending',
            return_requested: false,
            return_status: 'none',
            renewal_count: 0,
            fine_amount: 0,
          };
          state.loans.push(loan);
          return fulfillJson(route, 200, {
            ok: true,
            message: `Borrow request submitted for ${book.title}. Awaiting staff approval.`,
            data: { transaction_code: loan.transaction_code, loan_id: loan.id, status: 'Pending' },
          });
        }
        if (action === 'return_unified') {
          const input = (body.get('return_input') || '').trim();
          const loan = state.loans.find(
            (l) =>
              l.user_id === user.id &&
              (l.status === 'Borrowed' || l.status === 'Overdue') &&
              (l.book_barcode === input || l.transaction_code === input),
          );
          if (!loan) {
            return fulfillJson(route, 404, { ok: false, errors: ['Active loan not found for that barcode or code.'] });
          }
          loan.return_requested = true;
          loan.return_status = 'pending';
          return fulfillJson(route, 200, {
            ok: true,
            message: `Return request submitted for ${loan.title}. Awaiting librarian approval.`,
          });
        }
      }

      if (sub === 'books' && method === 'GET') {
        const search = (url.searchParams.get('search') || '').trim().toLowerCase();
        const statusFilter = url.searchParams.get('status') || '';
        const filtered = state.books.filter((b) => {
          const matchesSearch =
            !search ||
            b.title.toLowerCase().includes(search) ||
            b.author.toLowerCase().includes(search) ||
            b.category_name.toLowerCase().includes(search) ||
            b.isbn.toLowerCase().includes(search);
          const matchesStatus = !statusFilter || b.status === statusFilter;
          return matchesSearch && matchesStatus;
        });
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            total: filtered.length,
            books: filtered,
            categories: Array.from(new Set(state.books.map((b) => b.category_name))),
            floors: Array.from(new Set(state.books.map((b) => b.floor_no))),
          },
        });
      }

      if (sub === 'borrow' && method === 'POST') {
        const bookBarcode = (body.get('book_barcode') || '').trim();
        const book = state.books.find((b) => b.barcode === bookBarcode || String(b.id) === bookBarcode);
        if (!book) {
          return fulfillJson(route, 404, { ok: false, errors: ['Book not found.'] });
        }
        if (book.available_quantity < 1) {
          return fulfillJson(route, 422, { ok: false, errors: ['No available copies.'] });
        }
        const activeCount = state.loans.filter(
          (l) => l.user_id === user.id && (l.status === 'Pending' || l.status === 'Borrowed' || l.status === 'Overdue'),
        ).length;
        if (activeCount >= 3) {
          return fulfillJson(route, 422, { ok: false, errors: ['Borrowing limit of 3 active books reached.'] });
        }
        if (
          state.loans.some(
            (l) => l.user_id === user.id && l.book_id === book.id && (l.status === 'Pending' || l.status === 'Borrowed' || l.status === 'Overdue'),
          )
        ) {
          return fulfillJson(route, 422, { ok: false, errors: ['You already have an active or pending request for this book.'] });
        }
        const today = todayIso();
        const loan: MockLoan = {
          id: state.nextId.loan++,
          transaction_code: `TXN-${state.nextId.loan}`,
          user_id: user.id,
          borrower: `${user.firstname} ${user.lastname}`,
          id_barcode: user.barcode,
          book_id: book.id,
          title: book.title,
          author: book.author,
          book_barcode: book.barcode,
          book_count: 1,
          borrow_date: today,
          due_date: addDays(today, 7),
          return_date: null,
          status: 'Pending',
          return_requested: false,
          return_status: 'none',
          renewal_count: 0,
          fine_amount: 0,
        };
        state.loans.push(loan);
        return fulfillJson(route, 200, {
          ok: true,
          message: `Borrow request submitted for ${book.title}. Awaiting staff approval.`,
          data: { transaction_code: loan.transaction_code, loan_id: loan.id, status: 'Pending' },
        });
      }

      if (sub === 'recommendations' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            personalized: state.searchHistory.length > 0,
            books: state.books.filter((b) => b.available_quantity > 0),
          },
        });
      }

      if (sub === 'search-history' && method === 'POST') {
        const term = (body.get('search') || '').trim();
        if (term) state.searchHistory.push(term);
        return fulfillJson(route, 200, { ok: true });
      }

      if (sub === 'holds' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: { holds: state.holds.filter((h) => h.user_id === user.id) },
        });
      }

      if (sub === 'holds' && method === 'POST') {
        const titleId = Number(body.get('title_id'));
        const book = state.books.find((b) => b.id === titleId);
        if (!book) return fulfillJson(route, 404, { ok: false, errors: ['Book not found.'] });
        if (
          state.holds.some(
            (h) => h.title_id === titleId && h.user_id === user.id && (h.status === 'queued' || h.status === 'offered' || h.status === 'claimed'),
          )
        ) {
          return fulfillJson(route, 422, { ok: false, errors: ['You are already in the hold queue for this title.'] });
        }
        const queuePos =
          state.holds.filter((h) => h.title_id === titleId && h.status === 'queued').length + 1;
        const hold: MockHold = {
          id: state.nextId.hold++,
          title_id: titleId,
          user_id: user.id,
          title: book.title,
          author: book.author,
          borrower_name: `${user.firstname} ${user.lastname}`,
          queue_position: queuePos,
          status: 'queued',
          status_label: 'Queued',
        };
        state.holds.push(hold);
        return fulfillJson(route, 200, {
          ok: true,
          message: `You joined the hold queue for ${book.title} at position ${queuePos}.`,
          data: { hold },
        });
      }

      if (sub === 'holds/action' && method === 'POST') {
        const holdId = Number(body.get('hold_id'));
        const action = body.get('action') || '';
        const hold = state.holds.find((h) => h.id === holdId && h.user_id === user.id);
        if (!hold) return fulfillJson(route, 404, { ok: false, errors: ['Hold not found.'] });
        if (action === 'cancel') {
          hold.status = 'cancelled';
          hold.status_label = 'Cancelled';
        } else if (action === 'claim') {
          hold.status = 'claimed';
          hold.status_label = 'Claimed';
        }
        return fulfillJson(route, 200, { ok: true, message: `Hold ${action}ed.` });
      }

      if (sub === 'renewals' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: { renewals: state.renewals.filter((r) => r.user_id === user.id) },
        });
      }

      if (sub === 'renewals' && method === 'POST') {
        const loanId = Number(body.get('loan_id'));
        const reason = (body.get('reason') || '').trim();
        const loan = state.loans.find((l) => l.id === loanId && l.user_id === user.id);
        if (!loan) return fulfillJson(route, 404, { ok: false, errors: ['Loan not found.'] });
        if (loan.status !== 'Borrowed') {
          return fulfillJson(route, 422, { ok: false, errors: ['Only active non-overdue loans are eligible for renewal.'] });
        }
        if (loan.renewal_count >= 1) {
          return fulfillJson(route, 422, { ok: false, errors: ['Maximum renewal limit reached for this loan.'] });
        }
        if (state.renewals.some((r) => r.loan_id === loanId && r.status === 'pending')) {
          return fulfillJson(route, 422, { ok: false, errors: ['A renewal request is already pending for this loan.'] });
        }
        const renewal: MockRenewal = {
          id: state.nextId.renewal++,
          loan_id: loanId,
          user_id: user.id,
          title: loan.title,
          borrower_name: loan.borrower,
          old_due_date: loan.due_date,
          requested_due_date: addDays(loan.due_date, 7),
          reason,
          status: 'pending',
        };
        state.renewals.push(renewal);
        return fulfillJson(route, 200, {
          ok: true,
          message: 'Renewal request submitted for librarian approval.',
          data: { renewal },
        });
      }

      return fulfillJson(route, 200, { ok: true, data: {} });
    }

    // --- Staff endpoints ---
    if (pathname.startsWith('/scan2borrow/api/staff/')) {
      if (!isStaff(state.currentUser)) {
        return fulfillJson(route, state.currentUser ? 403 : 401, { ok: false, errors: ['Staff access required.'] });
      }

      if (pathname === '/scan2borrow/api/staff/dashboard' && method === 'GET') {
        const pending = state.loans.filter((l) => l.status === 'Pending');
        const returnApprovals = state.loans
          .filter((l) => l.return_requested && l.return_status === 'pending')
          .map((l) => ({ ...l, type: 'borrower', requested_at: todayIso() }));
        const totalCopies = state.books.reduce((s, b) => s + b.quantity, 0);
        const availableCopies = state.books.reduce((s, b) => s + b.available_quantity, 0);
        const borrowedCopies = state.books.reduce((s, b) => s + b.borrowed_quantity, 0);
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            stats: {
              total_books: totalCopies,
              available_books: availableCopies,
              borrowed_books: borrowedCopies,
              borrowers: state.users.filter((u) => u.role === 'student' || u.role === 'teacher').length,
              active_loans: state.loans.filter((l) => l.status === 'Borrowed' || l.status === 'Overdue').length,
              overdue_loans: state.loans.filter((l) => l.status === 'Overdue').length,
              pending_approvals: pending.length,
            },
            overview: {},
            recent: state.loans.slice(-5),
            pending,
            return_approvals: returnApprovals,
          },
        });
      }

      if (pathname === '/scan2borrow/api/staff/notifications' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          notifications: state.loans.filter((l) => l.status === 'Pending'),
        });
      }

      if (pathname === '/scan2borrow/api/staff/return-approvals' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            returns: state.loans
              .filter((l) => l.return_requested && l.return_status === 'pending')
              .map((l) => ({ ...l, type: 'borrower', requested_at: todayIso() })),
          },
        });
      }

      if (pathname === '/scan2borrow/api/staff/borrowing-action' && method === 'POST') {
        const id = Number(body.get('borrowing_id'));
        const action = body.get('action') || '';
        const loan = state.loans.find((l) => l.id === id);
        if (!loan) return fulfillJson(route, 404, { ok: false, errors: ['Borrow request not found.'] });
        const book = state.books.find((b) => b.id === loan.book_id);
        if (action === 'approve') {
          loan.status = 'Borrowed';
          if (book) recalcBook(state, book);
          return fulfillJson(route, 200, { ok: true, message: `Borrow request for ${loan.title} approved.` });
        }
        loan.status = 'Rejected';
        return fulfillJson(route, 200, { ok: true, message: `Borrow request for ${loan.title} rejected.` });
      }

      if (pathname === '/scan2borrow/api/staff/return-action' && method === 'POST') {
        const id = Number(body.get('id'));
        const action = body.get('action') || '';
        const loan = state.loans.find((l) => l.id === id);
        if (!loan) return fulfillJson(route, 404, { ok: false, errors: ['Return request not found.'] });
        const book = state.books.find((b) => b.id === loan.book_id);
        if (action === 'approve') {
          loan.status = 'Returned';
          loan.return_date = todayIso();
          loan.return_status = 'approved';
          loan.return_requested = false;
          if (book) recalcBook(state, book);
          return fulfillJson(route, 200, { ok: true, message: `Return approved for ${loan.title}. Copy is now available.` });
        }
        loan.return_status = 'rejected';
        loan.return_requested = false;
        return fulfillJson(route, 200, { ok: true, message: `Return rejected for ${loan.title}.` });
      }

      if (pathname === '/scan2borrow/api/staff/reservations' && method === 'GET') {
        return fulfillJson(route, 200, { ok: true, data: { reservations: state.holds } });
      }

      if (pathname === '/scan2borrow/api/staff/reservations/action' && method === 'POST') {
        const holdId = Number(body.get('hold_id'));
        const hold = state.holds.find((h) => h.id === holdId);
        if (!hold) return fulfillJson(route, 404, { ok: false, errors: ['Hold not found.'] });
        hold.status = 'fulfilled';
        hold.status_label = 'Fulfilled';
        return fulfillJson(route, 200, { ok: true, message: 'Hold fulfilled.' });
      }

      if (pathname === '/scan2borrow/api/staff/renewals' && method === 'GET') {
        return fulfillJson(route, 200, { ok: true, data: { renewals: state.renewals } });
      }

      if (pathname === '/scan2borrow/api/staff/renewals/action' && method === 'POST') {
        const renewalId = Number(body.get('renewal_id'));
        const action = body.get('action') || '';
        const renewal = state.renewals.find((r) => r.id === renewalId);
        if (!renewal) return fulfillJson(route, 404, { ok: false, errors: ['Renewal request not found.'] });
        const loan = state.loans.find((l) => l.id === renewal.loan_id);
        if (action === 'approve') {
          renewal.status = 'approved';
          if (loan) {
            loan.due_date = renewal.requested_due_date;
            loan.renewal_count += 1;
          }
          return fulfillJson(route, 200, { ok: true, message: 'Renewal approved and due date extended by 7 days.' });
        }
        renewal.status = 'rejected';
        return fulfillJson(route, 200, { ok: true, message: 'Renewal rejected.' });
      }

      if (pathname === '/scan2borrow/api/staff/reports' && method === 'GET') {
        const type = url.searchParams.get('type') || 'borrowed';
        const category = url.searchParams.get('category') || '';
        const report = buildReport(state, type, category);
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            report,
            categories: Array.from(new Set(state.books.map((b) => b.category_name))),
          },
        });
      }

      if (pathname === '/scan2borrow/api/staff/reports/export' && method === 'GET') {
        const type = url.searchParams.get('type') || 'borrowed';
        const category = url.searchParams.get('category') || '';
        const report = buildReport(state, type, category);
        const csv = toCsv(report.headers, report.data);
        return route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="scan2borrow-${type}-report.csv"`,
          },
          body: csv,
        });
      }

      return fulfillJson(route, 200, { ok: true, data: {} });
    }

    // --- System Admin endpoints ---
    if (pathname.startsWith('/scan2borrow/api/admin/')) {
      if (!isSystemAdmin(state.currentUser)) {
        return fulfillJson(route, state.currentUser ? 403 : 401, {
          ok: false,
          errors: ['System administrator access required.'],
        });
      }
      if (pathname === '/scan2borrow/api/admin/staff') {
        return fulfillJson(route, 200, {
          ok: true,
          data: { staff: state.users.filter((u) => u.role === 'admin' || u.role === 'librarian') },
        });
      }
      if (pathname === '/scan2borrow/api/admin/profile-change-requests') {
        return fulfillJson(route, 200, { ok: true, data: { requests: [] } });
      }
      if (pathname === '/scan2borrow/api/admin/courses' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: { courses: state.courses.map((name, i) => ({ id: i + 1, name })) },
        });
      }
      if (pathname === '/scan2borrow/api/admin/courses' && method === 'POST') {
        const name = (body.get('name') || '').trim();
        if (!name) {
          return fulfillJson(route, 422, { ok: false, errors: ['Course name is required.'] });
        }
        state.courses.push(name);
        return fulfillJson(route, 201, {
          ok: true,
          message: 'Course added successfully.',
          data: { course: { id: state.courses.length, name } },
        });
      }
      if (pathname === '/scan2borrow/api/admin/backups' && method === 'GET') {
        return fulfillJson(route, 200, {
          ok: true,
          data: {
            backups: state.backups.map(({ raw_json: _raw, ...meta }) => meta),
          },
        });
      }
      if (pathname === '/scan2borrow/api/admin/backups' && method === 'POST') {
        const tables = {
          courses: state.courses.map((name, i) => ({ id: i + 1, name })),
          users: state.users.map((u) => ({ ...u })),
          books: state.books.map((b) => ({ ...b })),
          borrowing: state.loans.map((l) => ({ ...l })),
        };
        const checksum = createHash('sha256')
          .update(JSON.stringify(tables))
          .digest('hex');
        const id = `backup-20261227-120000-${String(state.nextId.backup++).padStart(8, '0')}`;
        const rowCounts = {
          courses: tables.courses.length,
          users: tables.users.length,
          books: tables.books.length,
          borrowing: tables.borrowing.length,
        };
        const rawJson = JSON.stringify({
          format: 'scan2borrow-backup',
          version: 1,
          id,
          created_at: new Date().toISOString(),
          created_by: state.currentUser?.id ?? 0,
          checksum,
          row_counts: rowCounts,
          tables,
        });
        const entry: MockBackupEntry = {
          id,
          filename: `${id}.json`,
          created_at: new Date().toISOString(),
          created_by: state.currentUser?.id ?? 0,
          size_bytes: Buffer.byteLength(rawJson, 'utf8'),
          checksum,
          total_rows: Object.values(rowCounts).reduce((a, b) => a + b, 0),
          table_count: Object.keys(rowCounts).length,
          row_counts: rowCounts,
          raw_json: rawJson,
        };
        state.backups.unshift(entry);
        const { raw_json: _raw, ...meta } = entry;
        return fulfillJson(route, 201, {
          ok: true,
          message: 'Backup created successfully.',
          data: { backup: meta },
        });
      }
      if (pathname === '/scan2borrow/api/admin/backups/download' && method === 'GET') {
        const id = url.searchParams.get('id') || '';
        const entry = state.backups.find((b) => b.id === id);
        if (!entry) {
          return fulfillJson(route, 404, { ok: false, errors: ['Backup file not found.'] });
        }
        return route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': `attachment; filename="${entry.filename}"`,
            'X-Backup-Checksum': entry.checksum,
          },
          body: entry.raw_json,
        });
      }
      if (pathname === '/scan2borrow/api/admin/backups/restore' && method === 'POST') {
        const id = (body.get('id') || '').trim();
        const uploaded = (body.get('backup_json') || '').trim();
        const raw = id
          ? state.backups.find((b) => b.id === id)?.raw_json
          : uploaded;
        if (!raw) {
          return fulfillJson(route, 404, { ok: false, errors: ['Backup file not found.'] });
        }
        let parsed: { format?: string; version?: number; checksum?: string; tables?: Record<string, Array<Record<string, unknown>>> };
        try {
          parsed = JSON.parse(raw);
        } catch {
          return fulfillJson(route, 422, { ok: false, errors: ['Backup file is not valid JSON.'] });
        }
        if (parsed.format !== 'scan2borrow-backup' || parsed.version !== 1 || !parsed.tables || !parsed.checksum) {
          return fulfillJson(route, 422, { ok: false, errors: ['Unrecognized or invalid backup format.'] });
        }
        const allowedTables = new Set(['courses', 'users', 'books', 'borrowing']);
        for (const table of Object.keys(parsed.tables)) {
          if (!allowedTables.has(table)) {
            return fulfillJson(route, 422, { ok: false, errors: [`Backup contains disallowed table: ${table}`] });
          }
        }
        const computed = createHash('sha256').update(JSON.stringify(parsed.tables)).digest('hex');
        if (computed !== parsed.checksum) {
          return fulfillJson(route, 422, { ok: false, errors: ['Backup integrity check failed (checksum mismatch).'] });
        }
        if (Array.isArray(parsed.tables.courses)) {
          state.courses = parsed.tables.courses.map((c) => String(c.name ?? ''));
        }
        if (Array.isArray(parsed.tables.users)) {
          state.users = parsed.tables.users as unknown as MockUser[];
        }
        if (Array.isArray(parsed.tables.books)) {
          state.books = parsed.tables.books as unknown as MockBook[];
        }
        if (Array.isArray(parsed.tables.borrowing)) {
          state.loans = parsed.tables.borrowing as unknown as MockLoan[];
        }
        const rowCounts: Record<string, number> = {};
        for (const [table, rows] of Object.entries(parsed.tables)) {
          rowCounts[table] = rows.length;
        }
        return fulfillJson(route, 200, {
          ok: true,
          message: 'Backup restored and verified successfully.',
          data: {
            restored_tables: Object.keys(rowCounts).length,
            restored_rows: Object.values(rowCounts).reduce((a, b) => a + b, 0),
            row_counts: rowCounts,
            checksum: parsed.checksum,
            verified: true,
          },
        });
      }
      if (pathname === '/scan2borrow/api/admin/api-docs') {
        return fulfillJson(route, 200, { ok: true, data: { server_base_url: '', groups: [] } });
      }
      return fulfillJson(route, 200, { ok: true, data: {} });
    }

    return fulfillJson(route, 404, { ok: false, errors: [`Unhandled mock endpoint: ${method} ${pathname}`] });
  });

  return state;
}

export async function logout(page: Page): Promise<void> {
  // Always clear server/mock session so publicOnlyGuard allows visiting /login or /staff/login.
  await page.evaluate(async () => {
    try {
      await fetch('/scan2borrow/logout', { method: 'GET', credentials: 'same-origin', redirect: 'manual' });
    } catch {
      // Ignore network errors when no session exists yet.
    }
    try {
      globalThis.sessionStorage?.clear();
    } catch {
      // ignore
    }
  }).catch(() => {});
}

export async function loginAsBorrower(
  page: Page,
  barcode: string,
  { expectSuccess = true }: { expectSuccess?: boolean } = {},
): Promise<void> {
  await logout(page);
  await page.goto('/login');
  await page.locator('#barcode').fill(barcode);
  await page.locator('#borrower-login-form button[type="submit"]').click();
  if (expectSuccess) {
    await page.waitForURL(/\/(student|teacher)\/dashboard/);
  }
}

export async function loginAsStaff(
  page: Page,
  barcode: string,
  password: string,
  { expectSuccess = true }: { expectSuccess?: boolean } = {},
): Promise<void> {
  await logout(page);
  await page.goto('/staff/login');
  await page.locator('#staff-barcode').fill(barcode);
  await page.locator('#staff-password').fill(password);
  await page.locator('#staff-login-form button[type="submit"]').click();
  if (expectSuccess) {
    await page.waitForURL(/\/staff\/(aide\/)?dashboard/);
  }
}
