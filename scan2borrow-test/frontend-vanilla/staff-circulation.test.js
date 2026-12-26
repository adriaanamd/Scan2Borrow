import test from 'node:test';
import assert from 'node:assert/strict';
import { StaffCirculationService } from '../../scan2borrow-frontend-vanilla/features/staff/services/staff-circulation.service.js';
import { CirculationPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/circulation/circulation.page.js';

class FakeFormData {
  constructor() { this.values = []; }
  append(name, value) { this.values.push([name, String(value)]); }
}

function makeDocument() {
  const nodes = new Map();
  const node = (id, extra = {}) => {
    const value = {
      id,
      hidden: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      addEventListener() {},
      removeEventListener() {},
      classList: { add() {}, remove() {}, toggle() {} },
      ...extra,
    };
    nodes.set(id, value);
    return value;
  };
  return {
    nodes,
    node,
    getElementById(id) { return nodes.get(id) || null; },
    querySelector(selector) {
      if (selector.startsWith('#')) return nodes.get(selector.slice(1)) || null;
      return null;
    },
  };
}

function circulationDocument() {
  const document = makeDocument();
  [
    'circulation-status',
    'circulation-borrower',
    'circulation-borrower-photo',
    'circulation-borrower-course',
    'circulation-borrower-year',
    'circulation-borrower-status',
    'circulation-borrower-fine',
    'circulation-borrow-copy-barcode',
    'circulation-return-copy-barcode',
    'circulation-borrow-copy-list',
    'circulation-return-loans',
    'circulation-requested-count',
    'circulation-requested-books',
    'circulation-history-count',
    'circulation-history-list',
    'circulation-summary-active',
    'circulation-summary-returned',
    'circulation-summary-overdue',
    'circulation-summary-fine',
    'circulation-book-report-section',
    'circulation-book-report-loading',
    'circulation-book-report-error',
    'circulation-book-report-content',
    'circulation-book-report-title',
    'circulation-book-report-meta',
    'circulation-book-report-total',
    'circulation-book-report-available',
    'circulation-book-report-borrowed',
    'circulation-book-report-reserved',
    'circulation-book-report-history',
    'circulation-review-modal',
    'circulation-review-items',
    'circulation-approve-borrow',
    'circulation-borrower-form',
    'circulation-borrow-form',
    'circulation-return-form',
    'circulation-borrower-barcode',
    'circulation-book-barcode',
    'circulation-return-book-barcode',
    'circulation-due-date',
  ].forEach((id) => document.node(id));
  return document;
}

test('StaffCirculationService sends repeated barcode fields through FormData', async () => {
  const calls = [];
  const api = {
    get(path, params) { calls.push({ method: 'GET', path, params }); return Promise.resolve({ data: { borrower: {}, active_loans: [] } }); },
    post(path, body) { calls.push({ method: 'POST', path, body }); return Promise.resolve({ ok: true, data: {} }); },
  };
  const service = new StaffCirculationService({ api, formDataFactory: () => new FakeFormData() });

  await service.lookupStudent('STU-001');
  await service.borrow({ borrowerBarcode: 'STU-001', bookBarcodes: ['COPY-001', 'COPY-002'], dueDate: '2026-09-04' });
  await service.returnBooks({ borrowerId: 7, loanIds: [55, 56], copyBarcodes: ['COPY-001', 'COPY-002'] });
  await service.decideBorrowing('approve', 91);
  await service.decideReturn('approve', 'borrower_item', 31);

  assert.deepEqual(calls[0], { method: 'GET', path: '/scan2borrow/api/staff/circulation/borrower', params: { barcode: 'STU-001' } });
  assert.deepEqual(calls[1].body.values, [
    ['borrower_barcode', 'STU-001'],
    ['book_barcodes[]', 'COPY-001'],
    ['book_barcodes[]', 'COPY-002'],
    ['due_date', '2026-09-04'],
  ]);
  assert.deepEqual(calls[2].body.values, [
    ['borrower_id', '7'],
    ['loan_ids[]', '55'],
    ['loan_ids[]', '56'],
    ['copy_barcodes[]', 'COPY-001'],
    ['copy_barcodes[]', 'COPY-002'],
  ]);
  assert.deepEqual(calls[3], {
    method: 'POST',
    path: '/scan2borrow/api/staff/borrowing-action',
    body: { action: 'approve', borrowing_id: 91 },
  });
  assert.deepEqual(calls[4], {
    method: 'POST',
    path: '/scan2borrow/api/staff/return-action',
    body: { action: 'approve', type: 'borrower_item', id: 31, note: '' },
  });
});

test('CirculationPage opens the requested title report from the title_id query', async () => {
  const document = circulationDocument();
  const calls = [];
  const reportService = {
    load: async (titleId) => {
      calls.push(titleId);
      return { data: { report: {
        book: { title_id: 7, title: 'Clean Code', author: 'Martin', category_name: 'Computer Science', cover: '' },
        summary: { total_copies: 2, available_copies: 1, reserved_copies: 0, borrowed_copies: 1, active_loans: 1, returned_loans: 3, overdue_loans: 0 },
        history: [{ borrower: 'Grace Hopper', copy_barcode: 'COPY-2', borrow_date: '2026-08-01', due_date: '2026-08-08', return_date: '', status: 'Borrowed', fine_amount: '0.00' }],
        recent_activity: [],
      } } };
    },
  };
  const page = new CirculationPage(document, { service: {}, reportService, document, window: { location: { search: '?title_id=7' } } });

  page.start();
  await page.bookReportPromise;

  assert.deepEqual(calls, [7]);
  assert.equal(document.getElementById('circulation-book-report-section').hidden, false);
  assert.match(document.getElementById('circulation-book-report-title').textContent, /Clean Code/);
  assert.match(document.getElementById('circulation-book-report-history').innerHTML, /Grace Hopper/);
});

test('CirculationPage leaves the title report hidden without a title_id query', async () => {
  const document = circulationDocument();
  let calls = 0;
  const page = new CirculationPage(document, {
    service: {},
    reportService: { load: async () => { calls += 1; } },
    document,
    window: { location: { search: '' } },
  });

  page.start();
  await page.bookReportPromise;

  assert.equal(calls, 0);
  assert.equal(document.getElementById('circulation-book-report-section').hidden, true);
});

test('CirculationPage keeps scanned and manually entered borrow copies in one review flow', async () => {
  const document = circulationDocument();
  const calls = [];
  const service = {
    lookupStudent: async () => ({ data: {
      borrower: { id: 7, barcode: 'STU-001', name: 'Ada Lovelace', role: 'student', active_loans: 0 },
      active_loans: [],
    } }),
    borrow: async (payload) => { calls.push(payload); return { data: { transaction_code: 'S2B-DIRECT' }, message: 'Borrowing transaction approved.' }; },
    returnBooks: async () => ({ data: { returned: 0 }, message: 'Return processed successfully.' }),
  };
  const confirmations = [];
  const page = new CirculationPage(document, {
    service,
    document,
    window: { Scan2BorrowConfirmation: { confirm: async (config) => { confirmations.push(config); await config.onConfirm(); return true; } } },
  });

  await page.lookupStudent('STU-001');
  page.addBorrowCopy('COPY-SCANNED');
  page.addBorrowCopy('COPY-MANUAL');
  page.reviewBorrow();
  assert.equal(document.getElementById('circulation-review-modal').hidden, false);
  await page.approveBorrow();

  assert.equal(confirmations.length, 1);
  assert.deepEqual(calls[0].bookBarcodes, ['COPY-SCANNED', 'COPY-MANUAL']);
  assert.equal(page.borrowCopies.length, 0);
  page.rejectBorrow();
  assert.equal(calls.length, 1);
});

test('CirculationPage consumes a library aide handoff and preloads the borrow draft', async () => {
  const document = circulationDocument();
  document.querySelectorAll = () => [];
  const calls = [];
  let removedKey = '';
  const storage = {
    getItem(key) {
      return key === 'scan2borrow.circulation.handoff'
        ? JSON.stringify({ borrowerBarcode: 'STU-001', copyBarcodes: ['COPY-001', 'COPY-002'] })
        : null;
    },
    removeItem(key) { removedKey = key; },
  };
  const service = {
    lookupStudent: async (barcode) => {
      calls.push(barcode);
      return { data: {
        borrower: { id: 7, barcode, name: 'Ada Lovelace', role: 'student' },
        active_loans: [],
      } };
    },
  };
  const page = new CirculationPage(document, {
    service,
    document,
    window: { sessionStorage: storage },
  });

  page.start();
  await page.handoffPromise;

  assert.deepEqual(calls, ['STU-001']);
  assert.deepEqual(page.borrowCopies, [{ barcode: 'COPY-001' }, { barcode: 'COPY-002' }]);
  assert.equal(removedKey, 'scan2borrow.circulation.handoff');
});

test('CirculationPage binds the desk checkout form and approval button to the transaction flow', async () => {
  const document = circulationDocument();
  const formListeners = new Map();
  const borrowForm = document.getElementById('circulation-borrow-form');
  borrowForm.addEventListener = (type, listener) => formListeners.set(type, listener);

  const actionButtons = new Map();
  for (const action of ['review-borrow', 'approve-borrow']) {
    const listeners = new Map();
    actionButtons.set(action, {
      dataset: { circulationAction: action },
      addEventListener(type, listener) { listeners.set(type, listener); },
      async click() {
        return listeners.get('click')?.({
          preventDefault() {},
          stopPropagation() {},
          currentTarget: this,
          target: this,
        });
      },
    });
  }
  document.querySelectorAll = (selector) => selector === '[data-circulation-action]'
    ? [...actionButtons.values()]
    : [];

  const calls = [];
  const service = {
    lookupStudent: async () => ({ data: {
      borrower: { id: 7, barcode: 'STU-001', name: 'Ada Lovelace', role: 'student' },
      active_loans: [],
    } }),
    borrow: async (payload) => { calls.push(payload); return { message: 'Borrowing transaction approved.' }; },
  };
  const page = new CirculationPage(document, {
    service,
    document,
    window: { Scan2BorrowConfirmation: { confirm: async ({ onConfirm }) => onConfirm() } },
  });

  page.start();
  await page.lookupStudent('STU-001');
  document.getElementById('circulation-book-barcode').value = 'COPY-001';
  await formListeners.get('submit')({ preventDefault() {} });
  await actionButtons.get('review-borrow').click();
  await actionButtons.get('approve-borrow').click();

  assert.equal(document.getElementById('circulation-review-modal').hidden, true);
  assert.deepEqual(calls, [{ borrowerBarcode: 'STU-001', bookBarcodes: ['COPY-001'], dueDate: '' }]);
});

test('CirculationPage preserves the confirmation service receiver when approving a borrow', async () => {
  const document = circulationDocument();
  let submitted = 0;
  const confirmation = {
    pending: null,
    confirm(config) {
      this.pending = config;
      return config.onConfirm();
    },
  };
  const page = new CirculationPage(document, {
    service: {},
    document,
    window: { Scan2BorrowConfirmation: confirmation },
  });
  page.borrower = { barcode: 'STU-001', name: 'Ada Lovelace' };
  page.borrowCopies = [{ barcode: 'COPY-001' }];
  page.submitBorrow = async () => { submitted += 1; };

  await page.approveBorrow();

  assert.equal(submitted, 1);
  assert.equal(confirmation.pending.confirmLabel, 'Approve borrowing');
});

test('CirculationPage surfaces unavailable-copy errors without rejecting the approve action', async () => {
  const document = circulationDocument();
  const page = new CirculationPage(document, {
    service: {
      borrow: async () => { throw new Error('Book copy BK-0001 is not available.'); },
    },
    document,
    window: {
      Scan2BorrowConfirmation: {
        confirm: async ({ onConfirm }) => onConfirm(),
      },
    },
  });
  page.borrower = { barcode: 'STU-001', name: 'Ada Lovelace' };
  page.borrowCopies = [{ barcode: 'BK-0001' }];

  await assert.doesNotReject(() => page.approveBorrow());

  assert.equal(document.getElementById('circulation-status').textContent, 'Book copy BK-0001 is not available.');
  assert.equal(document.getElementById('circulation-status').dataset.state, 'error');
});

test('CirculationPage renders the verified borrower workflow sections from lookup data', async () => {
  const document = circulationDocument();
  const service = {
    lookupStudent: async () => ({ data: {
      borrower: {
        id: 7,
        barcode: 'STU-001',
        name: 'Ada Lovelace',
        role: 'student',
        status: 'active',
        photo: 'uploads/profile/grace.jpg',
        course: 'Computer Science',
        year_level: '3',
        active_loans: 1,
      },
      active_loans: [{ id: 55, copy_barcode: 'COPY-001', title: 'Clean Code', due_date: '2026-09-04' }],
      requested_books: [
        { id: 91, request_type: 'borrow', title: 'Algorithms', author: 'Thomas Cormen', requested_at: '2026-10-30', due_date: '2026-11-01', status: 'Pending' },
        { id: 31, request_type: 'return', type: 'borrower_item', title: 'Database Systems', author: 'A. Author', requested_at: '2026-10-30', due_date: '2026-10-20', return_status: 'pending' },
      ],
      summary: { active: 1, returned: 2, overdue: 0, total_fine: 0 },
      history: [{ title: 'Clean Code', author: 'Robert C. Martin', status: 'Returned', borrow_date: '2026-08-01', return_date: '2026-08-08' }],
    } }),
  };
  const page = new CirculationPage(document, { service, document, window: {} });

  await page.lookupStudent('STU-001');

  assert.equal(document.getElementById('circulation-borrower-course').textContent, 'Computer Science');
  assert.equal(document.getElementById('circulation-borrower-year').textContent, '3');
  assert.match(document.getElementById('circulation-borrower-photo').innerHTML, /src="\/scan2borrow\/uploads\/profile\/grace\.jpg"/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Algorithms/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Database Systems/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Pending borrow request/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Return verification pending/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Due date:<\/strong> 2026-11-01/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Return date:<\/strong> Not returned/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Due date:<\/strong> 2026-10-20/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Return date:<\/strong> Pending verification/);
  assert.match(document.getElementById('circulation-requested-books').innerHTML, /Approve/);
  assert.match(document.getElementById('circulation-history-list').innerHTML, /Clean Code/);
  assert.equal(document.getElementById('circulation-summary-active').textContent, '1');
});

test('CirculationPage selects exact active loans for scanned and manual returns', async () => {
  const document = circulationDocument();
  const calls = [];
  const service = {
    lookupStudent: async () => ({ data: {
      borrower: { id: 7, barcode: 'STU-001', name: 'Ada Lovelace', role: 'student', active_loans: 2 },
      active_loans: [
        { id: 55, copy_barcode: 'COPY-001', title: 'Clean Code', due_date: '2026-09-04' },
        { id: 56, copy_barcode: 'COPY-002', title: 'Refactoring', due_date: '2026-09-04' },
      ],
    } }),
    borrow: async () => ({ data: {}, message: '' }),
    returnBooks: async (payload) => { calls.push(payload); return { data: { returned: 2, total_fine: 0 }, message: 'Return processed successfully.' }; },
  };
  const page = new CirculationPage(document, { service, document, window: {} });

  await page.lookupStudent('STU-001');
  page.addReturnCopy('COPY-001');
  page.selectReturnLoan(56, true);
  await page.submitReturn();

  assert.deepEqual(calls[0], {
    borrowerId: 7,
    loanIds: [55, 56],
    copyBarcodes: ['COPY-001', 'COPY-002'],
  });
  assert.equal(page.returnLoans.length, 0);
});

test('CirculationPage keeps normalized and legacy loans distinct when numeric IDs overlap', async () => {
  const document = circulationDocument();
  const calls = [];
  const service = {
    lookupStudent: async () => ({ data: {
      borrower: { id: 7, barcode: 'STU-001', name: 'Ada Lovelace', role: 'student', active_loans: 2 },
      active_loans: [
        { id: 55, storage: 'normalized', loan_key: 'normalized:55', copy_barcode: 'COPY-001', title: 'Clean Code' },
        { id: 55, storage: 'legacy', loan_key: 'legacy:55', copy_barcode: 'LEGACY-001', title: 'Legacy Copy' },
      ],
    } }),
    returnBooks: async (payload) => { calls.push(payload); return { data: { returned: 2 }, message: 'Return processed successfully.' }; },
  };
  const page = new CirculationPage(document, { service, document, window: {} });

  await page.lookupStudent('STU-001');
  page.addReturnCopy('COPY-001');
  page.addReturnCopy('LEGACY-001');
  await page.submitReturn();

  assert.deepEqual(calls[0], {
    borrowerId: 7,
    loanIds: [55, 55],
    copyBarcodes: ['COPY-001', 'LEGACY-001'],
  });
});
