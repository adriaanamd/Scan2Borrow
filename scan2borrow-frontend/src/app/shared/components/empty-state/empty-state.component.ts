import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty-state text-center text-muted py-4">
      @if (title()) {
        <h5 class="mb-1">{{ title() }}</h5>
      }
      <p class="mb-0">{{ message() }}</p>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input<string>('');
  readonly message = input<string>('No results found.');
}
