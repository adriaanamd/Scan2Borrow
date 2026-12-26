import { TestBed } from '@angular/core/testing';
import { ConfirmationService } from '@app/core/services/confirmation.service';

describe('ConfirmationService', () => {
  let service: ConfirmationService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ConfirmationService] });
    service = TestBed.inject(ConfirmationService);
  });

  it('resolves true when accepted and runs onConfirm callback', async () => {
    const onConfirm = vi.fn();
    const promise = service.confirm({
      title: 'Archive book?',
      message: 'This cannot be undone.',
      confirmLabel: 'Archive',
      confirmClass: 'btn-danger',
      onConfirm,
    });

    expect(service.state()?.title).toBe('Archive book?');
    await service.accept();

    expect(await promise).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(service.state()).toBeNull();
  });

  it('resolves false when cancelled without running onConfirm', async () => {
    const onConfirm = vi.fn();
    const promise = service.confirm({ title: 'Log out?', onConfirm });

    service.cancel();
    expect(await promise).toBe(false);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(service.state()).toBeNull();
  });
});
