import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTeacherDashboard, normalizeTeacherUser } from '../../scan2borrow-frontend-vanilla/features/teacher/models/index.js';
import { TeacherDashboardService, TeacherSettingsService } from '../../scan2borrow-frontend-vanilla/features/teacher/services/index.js';
import { TeacherDashboardPage } from '../../scan2borrow-frontend-vanilla/features/teacher/pages/dashboard/teacher-dashboard.page.js';
import { TeacherSettingsPage } from '../../scan2borrow-frontend-vanilla/features/teacher/pages/settings/teacher-settings.page.js';

test('teacher models preserve teacher role, profile fields, and dashboard defaults', () => {
  assert.deepEqual(normalizeTeacherUser({ name: 'Lee', department: 'Library', position: 'Faculty' }), {
    name: 'Lee', barcode: '', role: 'Teacher', department: 'Library', position: 'Faculty', contact_no: '',
  });
  const dashboard = normalizeTeacherDashboard({ user: { name: 'Lee' }, stats: { active: '1' } });
  assert.equal(dashboard.user.role, 'Teacher');
  assert.equal(dashboard.stats.active, 1);
  assert.deepEqual(dashboard.current_loans, []);
});

test('teacher services preserve due-date and contact-number payload branches', async () => {
  const calls = [];
  const api = {
    get: async (path, params) => { calls.push({ method: 'GET', path, params }); return { ok: true, data: { user: {} } }; },
    post: async (path, body) => { calls.push({ method: 'POST', path, body }); return { ok: true, data: {} }; },
  };
  const dashboard = new TeacherDashboardService({ api });
  const settings = new TeacherSettingsService({ api });
  await dashboard.load();
  await dashboard.borrow('BOOK-9', '2026-09-30');
  await dashboard.borrowBulk([{ title_id: 12, quantity: 2, barcodes: ['C-01', 'C-02'] }], '2026-09-30');
  await dashboard.returnBook('TXN-9');
  await settings.load();
  assert.deepEqual(calls, [
    { method: 'GET', path: '/scan2borrow/api/teacher/dashboard', params: {} },
    { method: 'POST', path: '/scan2borrow/api/teacher/dashboard', body: { action: 'borrow', book_barcode: 'BOOK-9', due_date: '2026-09-30' } },
    { method: 'POST', path: '/scan2borrow/api/teacher/dashboard', body: { action: 'borrow', items: [{ title_id: 12, quantity: 2, barcodes: ['C-01', 'C-02'] }], due_date: '2026-09-30' } },
    { method: 'POST', path: '/scan2borrow/api/teacher/dashboard', body: { action: 'return_unified', return_input: 'TXN-9' } },
    { method: 'GET', path: '/scan2borrow/api/teacher/dashboard', params: {} },
  ]);
});

test('teacher pages expose dashboard and settings feature boundaries', () => {
  assert.equal(TeacherDashboardPage.name, 'TeacherDashboardPage');
  assert.equal(typeof TeacherDashboardPage.prototype.render, 'function');
  assert.equal(TeacherSettingsPage.name, 'TeacherSettingsPage');
  assert.equal(typeof TeacherSettingsPage.prototype.render, 'function');
});

test('teacher dashboard renders department and position in the profile panel', () => {
  const elements = new Map([
    ['teacher-name', { textContent: '' }],
    ['current-user-name', { textContent: '' }],
    ['teacher-meta', { textContent: '' }],
    ['teacher-barcode', { textContent: '' }],
    ['active-count', { textContent: '' }],
    ['overdue-count', { textContent: '' }],
    ['fine-total', { textContent: '' }],
    ['on-time-rate', { textContent: '' }],
    ['teacher-department', { textContent: '' }],
    ['teacher-position', { textContent: '' }],
  ]);
  const page = Object.create(TeacherDashboardPage.prototype);
  page.renderProfilePhoto = () => {};
  page.renderRecentActivity = () => {};
  page.renderLoans = () => {};
  page.loadRenewals = () => {};
  page.renderBarcode = () => {};
  const previousDocument = globalThis.document;
  globalThis.document = { getElementById: (id) => elements.get(id) || null };

  try {
    page.render({
      user: { name: 'Lee', barcode: 'T-1', department: 'Library', position: 'Faculty' },
      stats: {},
      current_loans: [],
    });
  } finally {
    globalThis.document = previousDocument;
  }

  assert.equal(elements.get('teacher-department').textContent, 'Library');
  assert.equal(elements.get('teacher-position').textContent, 'Faculty');
});

test('teacher dashboard renders the approved profile photo in the hero avatar', () => {
  const avatar = {
    innerHTML: '',
    textContent: '',
    classList: { add() {}, remove() {} },
  };
  const document = { getElementById: (id) => (id === 'teacher-avatar' ? avatar : null) };
  const page = Object.create(TeacherDashboardPage.prototype);

  page.renderProfilePhoto({ photo: 'uploads/profile/faculty.jpg' }, document);

  assert.match(avatar.innerHTML, /<img[^>]+src="\/scan2borrow\/uploads\/profile\/faculty\.jpg"/);
  assert.match(avatar.innerHTML, /alt="Profile photo"/);
});

test('teacher dashboard renders approved data-image profile photos', () => {
  const avatar = {
    innerHTML: '',
    classList: { add() {}, remove() {} },
  };
  const document = { getElementById: (id) => (id === 'teacher-avatar' ? avatar : null) };
  const page = Object.create(TeacherDashboardPage.prototype);

  page.renderProfilePhoto({ photo: 'data:image/jpeg;base64,ZmFrZQ==' }, document);

  assert.match(avatar.innerHTML, /src="data:image\/jpeg;base64,ZmFrZQ=="/);

  page.renderProfilePhoto({ photo: '/uploads/profile/faculty.jpg' }, document);

  assert.match(avatar.innerHTML, /src="\/scan2borrow\/uploads\/profile\/faculty\.jpg"/);
});
