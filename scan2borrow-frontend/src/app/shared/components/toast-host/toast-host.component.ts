import { Component, inject } from '@angular/core';
import { ToastService, ToastType } from '../../../core/services/toast.service';
import { UiIconComponent } from '../ui-icon/ui-icon.component';

@Component({
  selector: 'app-toast-host',
  imports: [UiIconComponent],
  template: `
    <div
      id="toast-host"
      class="toast-container position-fixed bottom-0 end-0 p-3"
      style="z-index: 1090"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="toast show align-items-center text-bg-{{ toast.type }} border-0"
          role="alert"
          aria-atomic="true"
        >
          <div class="d-flex">
            <div class="toast-body">
              <app-ui-icon [name]="iconFor(toast.type)" size="sm" />
              <span>{{ toast.message }}</span>
            </div>
            <button
              type="button"
              class="btn-close btn-close-white me-2 m-auto"
              aria-label="Close"
              (click)="toastService.dismiss(toast.id)"
            ></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastHostComponent {
  readonly toastService = inject(ToastService);

  iconFor(type: ToastType): string {
    if (type === 'success') return 'check';
    if (type === 'danger' || type === 'warning') return 'warning';
    return 'bell';
  }
}
