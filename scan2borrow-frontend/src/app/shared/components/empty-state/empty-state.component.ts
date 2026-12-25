import { Component, input } from '@angular/core';
import { UiIconComponent } from '../ui-icon/ui-icon.component';

@Component({
  selector: 'app-empty-state',
  imports: [UiIconComponent],
  template: `
    <div class="inst-state empty-state">
      <div class="inst-state__icon" aria-hidden="true">
        <app-ui-icon [name]="icon()" size="lg" />
      </div>
      @if (title()) {
        <h5 class="h6 mb-1">{{ title() }}</h5>
      }
      <p class="small mb-0">{{ message() }}</p>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input<string>('');
  readonly message = input<string>('No results found.');
  readonly icon = input<string>('inbox');
}
