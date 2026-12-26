import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { ReservationService } from '@app/core/services/reservation.service';

describe('ReservationService', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
  let service: ReservationService;

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({
      providers: [ReservationService, { provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(ReservationService);
  });

  it('lists, joins, and acts on holds using role-scoped endpoints', async () => {
    await service.list('student');
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/holds');

    await service.join('teacher', 99);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/teacher/holds', { title_id: 99 });

    await service.action('student', 12, 'claim');
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/student/holds/action', {
      hold_id: 12,
      action: 'claim',
    });
  });
});
