import { TestBed } from '@angular/core/testing';
import { ModalService } from '@app/core/services/modal.service';

describe('ModalService', () => {
  let service: ModalService;
  let modalEl: HTMLFormElement;
  let showSpy: ReturnType<typeof vi.fn>;
  let hideSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    showSpy = vi.fn();
    hideSpy = vi.fn();
    modalEl = document.createElement('form');
    modalEl.id = 'test-modal';
    document.body.appendChild(modalEl);

    (globalThis as unknown as Record<string, unknown>)['bootstrap'] = {
      Modal: {
        getOrCreateInstance: vi.fn(() => ({ show: showSpy, hide: hideSpy })),
      },
    };

    TestBed.configureTestingModule({ providers: [ModalService] });
    service = TestBed.inject(ModalService);
  });

  afterEach(() => {
    modalEl.remove();
    delete (globalThis as unknown as Record<string, unknown>)['bootstrap'];
  });

  it('shows, hides, and resets modal elements via bootstrap when present', () => {
    const resetSpy = vi.spyOn(modalEl, 'reset');
    service.show('test-modal');
    service.hide('test-modal');
    service.reset('test-modal');

    expect(showSpy).toHaveBeenCalledTimes(1);
    expect(hideSpy).toHaveBeenCalledTimes(1);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });
});
