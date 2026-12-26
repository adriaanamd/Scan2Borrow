import test from 'node:test';
import assert from 'node:assert/strict';
import { StaffBookReportService } from '../../scan2borrow-frontend-vanilla/features/staff/services/book-report.service.js';

test('StaffBookReportService loads one title report with the title ID query', async () => {
  const calls = [];
  const service = new StaffBookReportService({
    api: {
      get: async (path, params) => {
        calls.push({ path, params });
        return { ok: true, data: { report: { book: { title_id: 7 } } } };
      },
    },
  });

  const response = await service.load('7');

  assert.deepEqual(calls, [{ path: '/scan2borrow/api/staff/book-report', params: { title_id: 7 } }]);
  assert.equal(response.data.report.book.title_id, 7);
});

test('StaffBookReportService rejects invalid title IDs before making a request', async () => {
  const service = new StaffBookReportService({ api: { get: async () => { throw new Error('must not call API'); } } });

  await assert.rejects(() => service.load('0'), /valid title/i);
  await assert.rejects(() => service.load('not-a-number'), /valid title/i);
});
