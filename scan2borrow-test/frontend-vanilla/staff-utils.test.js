import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StaffReportService, StaffNotificationService } from '../../scan2borrow-frontend-vanilla/features/staff/services/index.js';
import { StaffOverdueService } from '../../scan2borrow-frontend-vanilla/features/staff/services/overdue.service.js';
import { ReportsPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/reports/reports.page.js';
import { OverduePage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/overdue/overdue.page.js';
import { StaffGuestRequestService } from '../../scan2borrow-frontend-vanilla/features/staff/services/guest-request.service.js';
import { StaffNotifyPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/notify/notify.page.js';
import { GuestRequestsPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/guest-requests/guest-requests.page.js';
import { AdminStaffService } from '../../scan2borrow-frontend-vanilla/features/staff/services/admin-staff.service.js';
import { AdminStaffPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/admin-staff/admin-staff.page.js';
import { ApiDocsPage } from '../../scan2borrow-frontend-vanilla/features/staff/pages/api-docs/api-docs.page.js';

function reportsFixture({ rows, query = '?type=overdue', service, jspdf } = {}) {
  const nodes = new Map();
  const makeNode = (extra = {}) => {
    const listeners = new Map();
    return {
      children: [],
      dataset: {},
      disabled: false,
      hidden: false,
      classList: { added: [], add(value) { this.added.push(value); } },
      addEventListener(type, listener) { listeners.set(type, listener); },
      click() { listeners.get('click')?.({ preventDefault() {}, target: this, currentTarget: this }); },
      replaceChildren(...children) { this.children = children; },
      appendChild(child) { this.children.push(child); },
      querySelector(selector) { return this.children.find((child) => child.selector === selector) || null; },
      setAttribute(name, value) { this[name] = value; },
      ...extra,
    };
  };
  const root = makeNode({ querySelector(selector) { return nodes.get(selector) || null; } });
  const table = makeNode();
  table.querySelector = (selector) => selector === 'thead' ? nodes.get('thead') : nodes.get('tbody');
  nodes.set('#staff-report-table', table);
  nodes.set('thead', makeNode());
  nodes.set('tbody', makeNode());
  for (const selector of [
    '#staff-report-document', '#staff-report-title', '#staff-report-period', '#staff-report-count',
    '#staff-report-category', '#staff-report-generated', '#staff-report-status', '#export-report-link', '#generate-report-link',
    '#download-report-pdf', '#staff-report-pagination', '#staff-report-range',
    '#staff-report-previous', '#staff-report-next', 'select[name="type"]',
    'select[name="category"]', 'input[name="from"]', 'input[name="to"]',
  ]) nodes.set(selector, makeNode());

  const created = [];
  const document = { createElement(tag) { const node = makeNode({ tag, textContent: '', selector: tag }); created.push(node); return node; } };
  const calls = [];
  const defaultService = {
    async load(filters) {
      calls.push(filters);
      return { data: { report: { label: 'Overdue Books', headers: ['Title'], data: rows || [] }, categories: ['Computer Science', 'English'] } };
    },
    exportUrl(filters) { return `/export?${filters.type}`; },
    printUrl(filters) { return `/print?${filters.type}`; },
  };
  let printed = false;
  const window = {
    location: { search: query },
    jspdf,
    requestAnimationFrame(callback) { callback(); },
    print() { printed = true; },
  };
  const page = new ReportsPage(root, { service: service || defaultService, window, document });
  return { page, nodes, calls, created, window, get printed() { return printed; } };
}

test('staff utility services preserve report filters, export/print flags, and notification actions', async () => {
  const calls = [];
  const api = {
    get: async (path, params) => { calls.push({ method: 'GET', path, params }); return { ok: true, data: { report: {} }, notifications: [] }; },
    post: async (path, body) => { calls.push({ method: 'POST', path, body }); return { ok: true }; },
  };
  const reports = new StaffReportService({ api });
  const notifications = new StaffNotificationService({ api, window: { setInterval: () => 1, clearInterval() {} } });
  await reports.load({ type: 'overdue', from: '2026-01-01', to: '2026-08-29', category: 'English' });
  assert.equal(reports.exportUrl({ type: 'overdue', from: '2026-01-01', category: 'English' }), '/scan2borrow/api/staff/reports/export?type=overdue&from=2026-01-01&category=English');
  assert.equal(reports.printUrl({ type: 'overdue', category: 'English' }), '/scan2borrow/staff/reports?type=overdue&print=1&category=English');
  await notifications.load({ action: 'pending_approvals' });
  assert.deepEqual(calls, [
    { method: 'GET', path: '/scan2borrow/api/staff/reports', params: { type: 'overdue', from: '2026-01-01', to: '2026-08-29', category: 'English' } },
    { method: 'GET', path: '/scan2borrow/api/staff/notifications', params: { action: 'pending_approvals' } },
  ]);
  notifications.stop();
});

test('reports and overdue pages expose their operational boundaries', async () => {
  let call;
  const overdue = new StaffOverdueService({ api: { get: async (path, params) => { call = { path, params }; return { ok: true, data: { overdue: [] } }; } } });
  await overdue.load();
  assert.deepEqual(call, { path: '/scan2borrow/api/staff/overdue', params: {} });
  assert.equal(ReportsPage.name, 'ReportsPage');
  assert.equal(typeof ReportsPage.prototype.render, 'function');
  assert.equal(OverduePage.name, 'OverduePage');
  assert.equal(typeof OverduePage.prototype.render, 'function');
});

test('reports page renders data, preserves links, and prints after report readiness', async () => {
  const nodes = new Map();
  const makeNode = (extra = {}) => ({
    children: [],
    dataset: {},
    classList: { added: [], add(value) { this.added.push(value); } },
    replaceChildren(...children) { this.children = children; },
    appendChild(child) { this.children.push(child); },
    querySelector(selector) { return this.children.find((child) => child.selector === selector) || null; },
    setAttribute(name, value) { this[name] = value; },
    ...extra,
  });
  const root = makeNode({
    querySelector(selector) { return nodes.get(selector) || null; },
  });
  const table = makeNode();
  table.querySelector = (selector) => selector === 'thead' ? nodes.get('thead') : nodes.get('tbody');
  nodes.set('#staff-report-table', table);
  nodes.set('thead', makeNode());
  nodes.set('tbody', makeNode());
  nodes.set('#staff-report-document', makeNode());
  nodes.set('#staff-report-title', makeNode());
  nodes.set('#staff-report-period', makeNode());
  nodes.set('#staff-report-count', makeNode());
  nodes.set('#staff-report-category', makeNode());
  nodes.set('#staff-report-generated', makeNode());
  nodes.set('#staff-report-status', makeNode());
  nodes.set('#export-report-link', makeNode());
  nodes.set('#generate-report-link', makeNode());
  nodes.set('select[name="type"]', makeNode());
  nodes.set('select[name="category"]', makeNode());
  nodes.set('input[name="from"]', makeNode());
  nodes.set('input[name="to"]', makeNode());

  const created = [];
  const document = { createElement(tag) { const node = makeNode({ tag, textContent: '', selector: tag }); created.push(node); return node; } };
  const service = {
    async load(filters) { return { data: { report: { label: 'Overdue Books', headers: ['Title'], data: [['Dune']] } }, filters }; },
    exportUrl(filters) { return `/export?${filters.type}`; },
    printUrl(filters) { return `/print?${filters.type}`; },
  };
  let printed = false;
  const window = {
    location: { search: '?type=overdue&from=2026-01-01&print=1' },
    requestAnimationFrame(callback) { callback(); },
    print() { printed = true; },
  };

  const page = new ReportsPage(root, { service, window, document });
  await page.load();

  assert.match(nodes.get('select[name="type"]').innerHTML, /overdue/);
  assert.equal(nodes.get('input[name="from"]').value, '2026-01-01');
  assert.equal(nodes.get('#export-report-link').href, '/export?overdue');
  assert.equal(nodes.get('#generate-report-link').href, '/print?overdue');
  assert.equal(nodes.get('#staff-report-title').textContent, 'Overdue Books');
  assert.equal(nodes.get('#staff-report-document').dataset.reportReady, 'true');
  assert.equal(root.classList.added[0], 'report-print-mode');
  assert.equal(printed, true);
  assert.ok(created.some((node) => node.tag === 'th' && node.textContent === 'Title'));
});

test('reports page paginates fetched rows and shows the complete result range', async () => {
  const rows = Array.from({ length: 25 }, (_, index) => [`Book ${index + 1}`]);
  const fixture = reportsFixture({ rows });

  await fixture.page.start();

  assert.equal(fixture.nodes.get('tbody').children.length, 10);
  assert.equal(fixture.nodes.get('#staff-report-range').textContent, '1–10 of 25');
  assert.equal(fixture.nodes.get('#staff-report-previous').disabled, true);
  assert.equal(fixture.nodes.get('#staff-report-next').disabled, false);
  assert.equal(fixture.nodes.get('#staff-report-count').textContent, '25 records');

  fixture.nodes.get('#staff-report-next').click();
  assert.equal(fixture.nodes.get('tbody').children.length, 10);
  assert.equal(fixture.nodes.get('#staff-report-range').textContent, '11–20 of 25');
  assert.equal(fixture.calls.length, 1);

  fixture.nodes.get('#staff-report-next').click();
  assert.equal(fixture.nodes.get('tbody').children.length, 5);
  assert.equal(fixture.nodes.get('#staff-report-range').textContent, '21–25 of 25');
  assert.equal(fixture.nodes.get('#staff-report-next').disabled, true);
});

test('reports page renders category options and preserves the selected category across report links', async () => {
  let loadedFilters;
  const fixture = reportsFixture({
    query: '?type=borrowed&category=Computer%20Science',
    service: {
      async load(filters) {
        loadedFilters = filters;
        return { data: { report: { label: 'Borrowed Books', headers: ['Title'], data: [['Clean Code']] }, categories: ['Computer Science', 'English'] }, filters };
      },
      exportUrl(filters) { return `/export?type=${filters.type}&category=${encodeURIComponent(filters.category)}`; },
      printUrl(filters) { return `/print?type=${filters.type}&category=${encodeURIComponent(filters.category)}`; },
    },
  });

  await fixture.page.start();

  assert.match(fixture.nodes.get('select[name="category"]').innerHTML, /All Categories/);
  assert.match(fixture.nodes.get('select[name="category"]').innerHTML, /value="Computer Science" selected/);
  assert.equal(fixture.nodes.get('select[name="category"]').value, 'Computer Science');
  assert.equal(fixture.nodes.get('#staff-report-category').textContent, 'Computer Science');
  assert.deepEqual(loadedFilters, { type: 'borrowed', from: '', to: '', category: 'Computer Science' });
  assert.equal(fixture.nodes.get('#export-report-link').href, '/export?type=borrowed&category=Computer%20Science');
  assert.equal(fixture.nodes.get('#generate-report-link').href, '/print?type=borrowed&category=Computer%20Science');
});

test('reports page resets pagination when filters load a new dataset', async () => {
  const firstRows = Array.from({ length: 25 }, (_, index) => [`Book ${index + 1}`]);
  const secondRows = Array.from({ length: 3 }, (_, index) => [`New book ${index + 1}`]);
  const calls = [];
  const responses = [firstRows, secondRows];
  const fixture = reportsFixture({
    query: '?type=overdue&from=2026-01-01',
    service: {
      async load(filters) {
        calls.push(filters);
        return { data: { report: { label: 'Overdue Books', headers: ['Title'], data: responses.shift() } } };
      },
      exportUrl(filters) { return `/export?${filters.type}`; },
      printUrl(filters) { return `/print?${filters.type}`; },
    },
  });

  await fixture.page.start();
  fixture.page.goToPage(2);
  assert.equal(fixture.nodes.get('#staff-report-range').textContent, '11–20 of 25');

  fixture.window.location.search = '?type=overdue&from=2026-02-01';
  await fixture.page.load();

  assert.equal(fixture.nodes.get('#staff-report-range').textContent, '1–3 of 3');
  assert.deepEqual(calls, [
    { type: 'overdue', from: '2026-01-01', to: '', category: '' },
    { type: 'overdue', from: '2026-02-01', to: '', category: '' },
  ]);
});

test('reports page exports every fetched row to PDF regardless of screen page', async () => {
  let pdfTableBody = [];
  let savedFilename = '';
  class FakePdf {
    autoTable(options) { pdfTableBody = options.body; }
    text() {}
    save(filename) { savedFilename = filename; }
  }
  const rows = Array.from({ length: 25 }, (_, index) => [`Book ${index + 1}`]);
  const fixture = reportsFixture({ rows, jspdf: { jsPDF: FakePdf } });

  await fixture.page.start();
  fixture.page.goToPage(2);
  await fixture.page.downloadPdf();

  assert.equal(pdfTableBody.length, 25);
  assert.match(savedFilename, /overdue/);
});

test('reports template exposes direct PDF and accessible pagination controls', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scan2borrow-frontend-vanilla');
  const template = fs.readFileSync(path.join(root, 'features/staff/pages/reports/reports.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'assets/css/staff-reports.css'), 'utf8');

  assert.match(template, /id="download-report-pdf"/);
  assert.match(template, /id="staff-report-pagination"/);
  assert.match(template, /id="staff-report-previous"/);
  assert.match(template, /id="staff-report-next"/);
  assert.match(template, /aria-live="polite"/);
  assert.match(template, /jspdf@2\.5\.2/);
  assert.match(template, /jspdf-autotable@3\.8\.4/);
  assert.match(styles, /\.report-pagination/);
  assert.match(styles, /\.report-pagination\s*\{[^}]*display:\s*none\s*!important/s);
});

test('staff notification and guest review boundaries preserve action payloads', async () => {
  let call;
  const service = new StaffGuestRequestService({ api: { get: async (path, params) => { call = { method: 'GET', path, params }; return { ok: true, data: { requests: [] } }; }, post: async (path, body) => { call = { method: 'POST', path, body }; return { ok: true }; } } });
  await service.load();
  await service.review(7, 'approve', 'Ready for release.');
  assert.deepEqual(call, { method: 'POST', path: '/scan2borrow/api/staff/guest-action', body: { id: 7, action: 'approve', notes: 'Ready for release.' } });
  assert.equal(StaffNotifyPage.name, 'StaffNotifyPage');
  assert.equal(typeof StaffNotifyPage.prototype.load, 'function');
  assert.equal(GuestRequestsPage.name, 'GuestRequestsPage');
  assert.equal(typeof GuestRequestsPage.prototype.render, 'function');
  assert.equal(typeof GuestRequestsPage.prototype.bindGuestReview, 'function');
});

test('staff notify page sends email and SMS actions through the notification service', async () => {
  const nodes = new Map();
  const makeNode = () => {
    const listeners = new Map();
    return {
      disabled: false,
      textContent: '',
      addEventListener(type, listener) { listeners.set(type, listener); },
      async click() {
        return listeners.get('click')?.({ preventDefault() {}, currentTarget: this, target: this });
      },
    };
  };
  for (const selector of ['#notify-name', '#notify-email', '#notify-contact', '#notify-loans', '#send-email', '#send-sms', '#notify-email-alert', '#notify-sms-alert']) {
    nodes.set(selector, makeNode());
  }

  const calls = [];
  const page = new StaffNotifyPage(
    { querySelector(selector) { return nodes.get(selector) || null; } },
    {
      borrowerService: {
        async details(id) {
          assert.equal(id, '7');
          return { data: { borrower: { id: 7, name: 'Grace Hopper', email: 'grace@example.test', contact_no: '09171234567' }, summary: { active: 2 } } };
        },
      },
      notificationService: {
        async send(id, channel) {
          calls.push([id, channel]);
          return { ok: true, message: `${channel} notification sent.` };
        },
      },
      window: { location: { search: '?id=7' } },
    },
  );

  await page.start();
  await nodes.get('#send-email').click();
  await nodes.get('#send-sms').click();

  assert.deepEqual(calls, [[7, 'email'], [7, 'sms']]);
  assert.equal(nodes.get('#notify-email-alert').textContent, 'email notification sent.');
  assert.equal(nodes.get('#notify-sms-alert').textContent, 'sms notification sent.');
});

test('staff notify page disables unavailable notification channels', async () => {
  const nodes = new Map();
  const makeNode = () => ({ disabled: false, textContent: '', addEventListener() {} });
  for (const selector of ['#notify-name', '#notify-email', '#notify-contact', '#notify-loans', '#send-email', '#send-sms', '#notify-email-alert', '#notify-sms-alert']) {
    nodes.set(selector, makeNode());
  }

  const page = new StaffNotifyPage(
    { querySelector(selector) { return nodes.get(selector) || null; } },
    {
      borrowerService: { async details() { return { data: { borrower: { id: 7, name: 'Grace Hopper' }, summary: { active: 0 } } }; } },
      notificationService: { async notify() { throw new Error('should not send'); } },
      window: { location: { search: '?id=7' } },
    },
  );

  await page.start();

  assert.equal(nodes.get('#send-email').disabled, true);
  assert.equal(nodes.get('#send-sms').disabled, true);
});

test('guest review waits for the confirmation resubmit before posting', async () => {
  const listeners = {};
  const form = {
    dataset: {},
    elements: { id: { value: '7' } },
    addEventListener(type, listener) { listeners[type] = listener; },
  };
  const root = {
    querySelector(selector) { return selector === '#reviewModal form' ? form : null; },
    querySelectorAll() { return []; },
  };
  const calls = [];
  const page = new GuestRequestsPage(root, {
    service: { async review(...args) { calls.push(args); } },
  });
  page.bindGuestReview();

  await listeners.submit({
    preventDefault() {},
    submitter: { value: 'approve', dataset: { confirmAction: 'approve' } },
  });
  assert.deepEqual(calls, []);

  form.dataset.confirmBypass = 'true';
  await listeners.submit({
    preventDefault() {},
    submitter: { value: 'approve', dataset: { confirmAction: 'approve' } },
  });
  assert.deepEqual(calls, [['7', 'approve', '']]);
});

test('guest request template has no competing inline modal population handlers', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scan2borrow-frontend-vanilla');
  const template = fs.readFileSync(path.join(root, 'features/staff/pages/guest-requests/guest-requests.html'), 'utf8');

  assert.doesNotMatch(template, /show\.bs\.modal/);
});

test('guest requests keep feedback hidden and remove the blank placeholder row', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scan2borrow-frontend-vanilla');
  const template = fs.readFileSync(path.join(root, 'features/staff/pages/guest-requests/guest-requests.html'), 'utf8');

  assert.match(template, /class="guest-requests-page"/);
  assert.match(template, /guest-requests\.css/);
  assert.match(template, /class="alert alert-success d-none guest-requests__feedback/);
  assert.match(template, /class="alert alert-danger d-none guest-requests__feedback/);
  assert.match(template, /guest-requests__section/);
  assert.match(template, /Loading guest requests/);
  assert.doesNotMatch(template, /data-id=""/);
  assert.doesNotMatch(template, /src=""\s+class="rounded-circle/);
});

test('guest request feedback keeps success and error messages mutually exclusive', () => {
  const nodes = {
    success: { classList: { values: new Set(['d-none']), add(value) { this.values.add(value); }, remove(value) { this.values.delete(value); } }, textContent: '' },
    error: { classList: { values: new Set(['d-none']), add(value) { this.values.add(value); }, remove(value) { this.values.delete(value); } }, textContent: '' },
  };
  const page = new GuestRequestsPage({ querySelector(selector) { return selector === '.alert.alert-success' ? nodes.success : selector === '.alert.alert-danger' ? nodes.error : null; } });

  page.showFeedback('error', 'Could not save guest request decision.');
  assert.equal(nodes.error.textContent, 'Could not save guest request decision.');
  assert.equal(nodes.error.classList.values.has('d-none'), false);
  assert.equal(nodes.success.classList.values.has('d-none'), true);

  page.showFeedback('success', 'Guest request approved and released.');
  assert.equal(nodes.success.textContent, 'Guest request approved and released.');
  assert.equal(nodes.success.classList.values.has('d-none'), false);
  assert.equal(nodes.error.classList.values.has('d-none'), true);
});

test('admin staff service preserves candidate search and role-management fields', async () => {
  const calls = [];
  const api = {
    get: async (path, params) => { calls.push({ method: 'GET', path, params }); return { ok: true, data: {} }; },
    post: async (path, body) => { calls.push({ method: 'POST', path, body }); return { ok: true }; },
  };
  const service = new AdminStaffService({ api });
  await service.list('faculty');
  await service.action('promote', 9, { role: 'librarian' });
  assert.deepEqual(calls, [
    { method: 'GET', path: '/scan2borrow/api/admin/staff', params: { bsearch: 'faculty' } },
    { method: 'POST', path: '/scan2borrow/api/admin/staff-action', body: { role: 'librarian', action: 'promote', user_id: 9 } },
  ]);
  assert.equal(AdminStaffPage.name, 'AdminStaffPage');
  assert.equal(typeof AdminStaffPage.prototype.render, 'function');
  assert.equal(typeof AdminStaffPage.prototype.bindAdminActions, 'function');
});

test('staff management keeps feedback hidden and gives the workflow scoped presentation hooks', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scan2borrow-frontend-vanilla');
  const template = fs.readFileSync(path.join(root, 'features/staff/pages/admin-staff/admin-staff.html'), 'utf8');

  assert.match(template, /class="alert alert-success d-none staff-management__feedback/);
  assert.match(template, /class="alert alert-danger d-none staff-management__feedback/);
  assert.match(template, /staff-management\.css/);
  assert.match(template, /staff-management__section/);
  assert.match(template, /staff-management__workflow-note/);
});

test('staff management rows expose grouped actions and readable status hooks', () => {
  const page = Object.create(AdminStaffPage.prototype);
  const staffRow = page.staffRows([{
    id: 4,
    barcode: 'ADMIN001',
    name: 'Library Admin',
    role: 'admin',
    email: 'admin@example.test',
    status: 'active',
  }]);
  const borrowerRow = page.borrowerRows([{ id: 9, barcode: '2024001', name: 'Student One', course: 'BSIT' }]);

  assert.match(staffRow, /staff-management__actions/);
  assert.match(staffRow, /staff-management__status staff-management__status--active/);
  assert.match(borrowerRow, /staff-management__promote-action/);
});

test('staff management feedback shows one labeled result at a time', () => {
  const makeAlert = () => ({
    textContent: '',
    classList: {
      names: new Set(['d-none']),
      add(name) { this.names.add(name); },
      remove(name) { this.names.delete(name); },
      contains(name) { return this.names.has(name); },
    },
  });
  const success = makeAlert();
  const error = makeAlert();
  const page = Object.create(AdminStaffPage.prototype);
  page.root = { querySelector: (selector) => selector.includes('success') ? success : error };

  page.showFeedback('success', 'Saved.');
  assert.equal(success.textContent, 'Saved.');
  assert.equal(success.classList.contains('d-none'), false);
  assert.equal(error.classList.contains('d-none'), true);

  page.showFeedback('error', 'Failed.');
  assert.equal(error.textContent, 'Failed.');
  assert.equal(error.classList.contains('d-none'), false);
  assert.equal(success.classList.contains('d-none'), true);
});

test('API docs page preserves grouped search/rendering boundaries', () => {
  assert.equal(ApiDocsPage.name, 'ApiDocsPage');
  for (const method of ['renderTags', 'renderOperations', 'group', 'operation', 'detail', 'empty']) {
    assert.equal(typeof ApiDocsPage.prototype[method], 'function', method);
  }
});
