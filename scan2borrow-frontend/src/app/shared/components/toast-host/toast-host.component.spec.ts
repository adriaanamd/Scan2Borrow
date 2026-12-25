import { TestBed } from '@angular/core/testing';
import { ToastService } from '../../../core/services/toast.service';
import { ToastHostComponent } from './toast-host.component';

describe('ToastHostComponent', () => {
  it('renders queued toasts and dismisses when close is clicked', () => {
    TestBed.configureTestingModule({ imports: [ToastHostComponent] });
    const toastService = TestBed.inject(ToastService);
    const fixture = TestBed.createComponent(ToastHostComponent);
    toastService.show('Book added', 'success');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Book added');
    expect(el.querySelector('.toast')?.className).toContain('text-bg-success');

    (el.querySelector('.btn-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.toast').length).toBe(0);
  });
});
