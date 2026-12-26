import { Component, computed, inject } from '@angular/core';
import { SessionService } from '../../../../core/auth/session.service';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { ThemeToggleCardComponent } from '../../../../shared/components/theme-toggle-card/theme-toggle-card.component';

@Component({
  selector: 'app-staff-settings-page',
  imports: [AppShellComponent, ThemeToggleCardComponent],
  template: `
    <app-shell
      title="Settings"
      [role]="resolvedRole()"
      [accessProfile]="resolvedAccessProfile()"
    >
      <div class="page-head">
        <div>
          <h2>{{ heading() }}</h2>
          <p>{{ subtitle() }}</p>
        </div>
      </div>

      <div style="max-width: 720px">
        <app-theme-toggle-card
          description="Saved directly to your staff account in the database so dark mode follows you across sessions and devices."
        />
      </div>
    </app-shell>
  `,
})
export class StaffSettingsComponent {
  private readonly session = inject(SessionService);

  readonly resolvedRole = computed(() => this.session.identity()?.role || 'admin');
  readonly resolvedAccessProfile = computed(() =>
    String(this.session.identity()?.access_profile || ''),
  );
  readonly isLibraryAide = computed(
    () => this.resolvedRole() === 'admin' && this.resolvedAccessProfile() === 'library_aide',
  );
  readonly heading = computed(() =>
    this.isLibraryAide() ? 'Library Aide Settings' : 'Administrator Settings',
  );
  readonly subtitle = computed(() =>
    this.isLibraryAide()
      ? 'Manage personal display preferences for your Library Aide desk account.'
      : 'Manage personal display preferences for your staff account.',
  );
}
