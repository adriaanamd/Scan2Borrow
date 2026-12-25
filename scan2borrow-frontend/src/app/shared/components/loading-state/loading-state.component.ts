import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-state',
  template: `
    <div class="inst-state" role="status" aria-live="polite">
      <div class="spinner-border spinner-border-sm text-primary me-2" aria-hidden="true"></div>
      <span class="small fw-semibold">{{ message() }}</span>
    </div>
  `,
})
export class LoadingStateComponent {
  readonly message = input<string>('Loading...');
}
