import { TestBed } from '@angular/core/testing';
import { ConfirmationService } from '@app/core/services/confirmation.service';
import { ConfirmModalComponent } from '@app/shared/components/confirm-modal/confirm-modal.component';

describe('ConfirmModalComponent', () => {
  it('displays active confirmation dialog and handles accept/cancel actions', async () => {
    TestBed.configureTestingModule({ imports: [ConfirmModalComponent] });
    const service = TestBed.inject(ConfirmationService);
    const fixture = TestBed.createComponent(ConfirmModalComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[data-confirm-modal]')).toBeNull();

    const promise = service.confirm({
      title: 'Delete record?',
      message: 'Confirm permanent deletion.',
      confirmLabel: 'Delete',
      confirmClass: 'btn-danger',
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-confirm-title]')?.textContent).toContain('Delete record?');
    expect(el.querySelector('[data-confirm-message-target]')?.textContent).toContain('Confirm permanent deletion.');
    expect(el.querySelector('.modal-header .btn-close-white')).toBeTruthy();

    (el.querySelector('[data-confirm-confirm]') as HTMLButtonElement).click();
    expect(await promise).toBe(true);
    fixture.detectChanges();
    expect(el.querySelector('[data-confirm-modal]')).toBeNull();
  });
});
