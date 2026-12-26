import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { RenewalService } from '@app/core/services/renewal.service';

describe('RenewalService', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
  let service: RenewalService;

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({
      providers: [RenewalService, { provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(RenewalService);
  });

  it('calls role-scoped renewal endpoints for student and teacher', async () => {
    await service.list('student');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/renewals');

    await service.request('teacher', 42, 'Need one more week');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/renewals', {
      loan_id: 42,
      reason: 'Need one more week',
    });
  });
});
