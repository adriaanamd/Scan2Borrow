import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import {
  TeacherDashboardService,
  TeacherProfileChangeService,
  TeacherSettingsService,
} from '@app/features/teacher/services/teacher.services';

describe('teacher services', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: ApiClient, useValue: apiMock }],
    });
  });

  it('calls teacher dashboard, bulk borrow, return, settings, and profile-change endpoints', async () => {
    const dash = TestBed.inject(TeacherDashboardService);
    await dash.load();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/dashboard', {});

    await dash.borrowBulk([{ title_id: 1, quantity: 2, barcodes: [] }], '2026-12-31');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/dashboard', {
      action: 'borrow',
      items: [{ title_id: 1, quantity: 2, barcodes: [] }],
      due_date: '2026-12-31',
    });

    await dash.returnBook('TXN-5');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/dashboard', {
      action: 'return_unified',
      return_input: 'TXN-5',
    });

    const settings = TestBed.inject(TeacherSettingsService);
    await settings.profile();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/settings', {});

    const changes = TestBed.inject(TeacherProfileChangeService);
    await changes.submit({ department: 'CABAIT' });
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/settings', {
      department: 'CABAIT',
    });
  });
});
