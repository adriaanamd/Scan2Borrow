import { TestBed } from '@angular/core/testing';
import { ToastService } from '@app/core/services/toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ToastService] });
    service = TestBed.inject(ToastService);
  });

  it('queues toasts with message and type and removes them by id', () => {
    const first = service.show('Saved book', 'success');
    const second = service.show('Failed request', 'danger');

    expect(service.toasts().length).toBe(2);
    expect(first.message).toBe('Saved book');
    expect(first.type).toBe('success');
    expect(second.type).toBe('danger');

    service.dismiss(first.id);
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].id).toBe(second.id);

    service.hideAll();
    expect(service.toasts().length).toBe(0);
  });

  it('auto-dismisses toasts after the specified duration', () => {
    vi.useFakeTimers();
    service.show('Auto dismissed', 'info', 3000);
    expect(service.toasts().length).toBe(1);
    vi.advanceTimersByTime(3000);
    expect(service.toasts().length).toBe(0);
    vi.useRealTimers();
  });
});
