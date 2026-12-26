import { Component, inject, input, OnInit } from '@angular/core';
import { ThemeService } from '../../../core/services/theme.service';
import { UiIconComponent } from '../ui-icon/ui-icon.component';

@Component({
  selector: 'app-theme-toggle-card',
  imports: [UiIconComponent],
  template: `
    <section class="soft-card theme-pref-card mb-4" aria-labelledby="theme-pref-heading">
      <div class="theme-pref-card__row">
        <div class="theme-pref-card__copy">
          <div class="theme-pref-card__icon" aria-hidden="true">
            <app-ui-icon [name]="theme.isDark() ? 'moon' : 'sun'" size="sm" />
          </div>
          <div>
            <div class="theme-pref-card__eyebrow">Appearance</div>
            <h3 id="theme-pref-heading" class="theme-pref-card__title">Dark Mode</h3>
            <p class="theme-pref-card__desc mb-0">
              {{ description() }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="theme-switch"
          role="switch"
          [attr.aria-checked]="theme.isDark()"
          [attr.aria-label]="theme.isDark() ? 'Disable dark mode' : 'Enable dark mode'"
          [class.is-dark]="theme.isDark()"
          [disabled]="theme.saving()"
          data-theme-toggle="true"
          (click)="toggleTheme()"
        >
          <span class="theme-switch__track" aria-hidden="true">
            <span class="theme-switch__thumb"></span>
          </span>
          <span class="theme-switch__label">
            @if (theme.saving()) {
              Saving...
            } @else {
              {{ theme.isDark() ? 'On' : 'Off' }}
            }
          </span>
        </button>
      </div>

      @if (theme.error()) {
        <div class="alert alert-danger py-2 px-3 mt-3 mb-0 small" role="alert">
          {{ theme.error() }}
        </div>
      } @else if (theme.feedback()) {
        <div class="alert alert-success py-2 px-3 mt-3 mb-0 small" role="status">
          {{ theme.feedback() }}
        </div>
      }
    </section>
  `,
})
export class ThemeToggleCardComponent implements OnInit {
  readonly theme = inject(ThemeService);
  readonly description = input<string>(
    'Saved to your account so your preferred theme follows you across sessions and devices.',
  );

  ngOnInit(): void {
    this.theme.feedback.set('');
    this.theme.error.set('');
  }

  async toggleTheme(): Promise<void> {
    await this.theme.toggle();
  }
}
