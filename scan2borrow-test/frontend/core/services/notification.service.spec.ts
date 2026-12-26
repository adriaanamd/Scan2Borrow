import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { NotificationService } from '@app/core/services/notification.service';

describe('NotificationService', () => {
  let apiMock: { get: ReturnType<typeof vi.fn> };
  let service: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();
    apiMock = { get: vi.fn().mockResolvedValue({ ok: true, data: { unread_count: 2 } }) };
    TestBed.configureTestingModule({
      providers: [NotificationService, { provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    service.stop();
    vi.useRealTimers();
  });

  it('polls staff notifications endpoint and manages polling timer', async () => {
    const onUpdate = vi.fn();
    service.start(onUpdate, 1000);

    await vi.advanceTimersByTimeAsync(1000);
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/notifications');
    expect(onUpdate).toHaveBeenCalledWith({ ok: true, data: { unread_count: 2 } });

    service.stop();
    await vi.advanceTimersByTimeAsync(2000);
    expect(apiMock.get).toHaveBeenCalledTimes(1);
  });
});
