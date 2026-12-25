import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-state',
  template: `
    <div class="text-center text-muted py-4" role="status">
      <div class="spinner-border spinner-border-sm me-2" aria-hidden="true"></div>
      <span>{{ message() }}</span>
    </div>
  `,
})
export class LoadingStateComponent {
  readonly message = input<string>('Loading...');
}
