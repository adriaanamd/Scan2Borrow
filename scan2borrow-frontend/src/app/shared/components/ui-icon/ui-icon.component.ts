import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICON_PATHS } from '../../../core/utils/icons';

@Component({
  selector: 'app-ui-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      [class]="iconClass()"
      [innerHTML]="svgBody()"
    ></svg>
  `,
})
export class UiIconComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input<string>('dashboard');
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  readonly iconClass = computed(() => {
    const s = this.size();
    return s === 'md' ? 'ui-icon' : `ui-icon ui-icon--${s}`;
  });

  readonly svgBody = computed<SafeHtml>(() => {
    const markup = ICON_PATHS[this.name()] ?? ICON_PATHS['dashboard'];
    return this.sanitizer.bypassSecurityTrustHtml(markup);
  });
}
