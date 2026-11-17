export class StaffBookReportService {
  constructor({ api } = {}) {
    this.api = api;
  }

  load(titleId) {
    const id = Number(titleId);
    if (!Number.isInteger(id) || id < 1) {
      return Promise.reject(new Error('A valid title ID is required.'));
    }
    return this.api.get('/scan2borrow/api/staff/book-report', { title_id: id });
  }
}
