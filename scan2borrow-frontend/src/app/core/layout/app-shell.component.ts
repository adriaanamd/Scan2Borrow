import { Component, computed, HostListener, inject, input, signal } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { SessionService } from '../auth/session.service';
import { AppNavbarComponent } from '../../shared/components/app-navbar/app-navbar.component';
import { UiIconComponent } from '../../shared/components/ui-icon/ui-icon.component';
import { INSTITUTIONAL_TOKENS } from '../theme/institutional-tokens';

export interface BorrowerNotification {
  id: number | string;
  title?: string;
  message?: string;
  created_at?: string;
  is_read?: number | boolean;
}

@Component({
  selector: 'app-shell',
  imports: [AppNavbarComponent, UiIconComponent],
  template: `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="app">
      <app-navbar
        [role]="resolvedRole()"
        [accessProfile]="resolvedAccessProfile()"
        [isOpen]="drawerOpen()"
        (navigate)="closeDrawer()"
      />
      <main class="main" id="main-content" tabindex="-1">
        <header class="topbar">
          <button
            type="button"
            class="sidebar-toggle"
            aria-controls="app-sidebar"
            [attr.aria-expanded]="drawerOpen()"
            [attr.aria-label]="drawerOpen() ? 'Close navigation' : 'Open navigation'"
            (click)="toggleDrawer()"
          >
            <span class="sidebar-toggle__bars" aria-hidden="true"></span>
          </button>
          <div class="topbar-context">
            <span class="topbar-institution">{{ institutionName }}</span>
            <h1 class="topbar-title">{{ title() }}</h1>
          </div>
          <div class="d-flex align-items-center gap-3">
            @if (showNotifications()) {
              <div class="borrower-notifications">
                <button
                  type="button"
                  class="borrower-notifications__toggle"
                  [attr.aria-expanded]="notificationsOpen()"
                  aria-controls="borrower-notifications-panel"
                  (click)="toggleNotifications()"
                >
                  <app-ui-icon name="bell" size="sm" />
                  <span class="borrower-notifications__label">Notifications</span>
                  <span class="borrower-notifications__badge" [hidden]="unreadCount() < 1">
                    {{ unreadCount() }}
                  </span>
                </button>
                <section
                  id="borrower-notifications-panel"
                  class="borrower-notifications__panel"
                  [hidden]="!notificationsOpen()"
                  aria-label="Notifications"
                >
                  <div class="borrower-notifications__header">
                    <strong>Notifications</strong>
                    <button type="button" data-notification-action="read-all" (click)="markAllRead()">
                      Mark all as read
                    </button>
                  </div>
                  <div class="borrower-notifications__list">
                    @if (notificationError()) {
                      <p class="borrower-notifications__empty">Notifications are temporarily unavailable.</p>
                    } @else if (notifications().length === 0) {
                      <p class="borrower-notifications__empty">No notifications yet.</p>
                    } @else {
                      @for (note of notifications(); track note.id) {
                        <button
                          type="button"
                          class="borrower-notification"
                          [class.is-unread]="+note.is_read! !== 1"
                          [attr.data-notification-id]="note.id"
                          (click)="markRead(note.id)"
                        >
                          <span class="borrower-notification__title">{{ note.title || 'Notification' }}</span>
                          <span class="borrower-notification__message">{{ note.message || '' }}</span>
                          <span class="borrower-notification__time">{{ note.created_at || '' }}</span>
                        </button>
                      }
                    }
                  </div>
                </section>
              </div>
            }
            <div class="topbar-user">
              <span class="user-role">{{ roleLabel() }}</span>
              <span class="user-name">{{ userName() }}</span>
            </div>
          </div>
        </header>
        <div class="content">
          <ng-content />
        </div>
        <footer class="app-footer">
          <span><strong>{{ institutionName }}</strong> &middot; {{ libraryLabel }}</span>
          <span>Scan2Borrow Circulation &amp; Catalog Platform</span>
        </footer>
      </main>
      <button
        type="button"
        class="sidebar-backdrop"
        [hidden]="!drawerOpen()"
        aria-label="Close navigation"
        (click)="closeDrawer()"
      ></button>
    </div>
  `,
})
export class AppShellComponent {
  private readonly session = inject(SessionService);
  private readonly api = inject(ApiClient);
  readonly institutionName = INSTITUTIONAL_TOKENS.institutionName;
  readonly libraryLabel = INSTITUTIONAL_TOKENS.libraryLabel;

  readonly title = input<string>('Scan2Borrow');
  readonly role = input<string>('');
  readonly accessProfile = input<string>('');
  readonly userLabel = input<string>('');

  readonly drawerOpen = signal(false);
  readonly notificationsOpen = signal(false);
  readonly notifications = signal<BorrowerNotification[]>([]);
  readonly unreadCount = signal(0);
  readonly notificationError = signal(false);

  readonly resolvedRole = computed(() => this.role() || this.session.identity()?.role || '');
  readonly resolvedAccessProfile = computed(
    () => this.accessProfile() || String(this.session.identity()?.access_profile || ''),
  );
  readonly userName = computed(() => this.userLabel() || String(this.session.identity()?.name || 'User'));
  readonly roleLabel = computed(() => {
    const role = this.resolvedRole();
    if (role === 'admin' && this.resolvedAccessProfile() === 'library_aide') return 'Library Aide';
    return role ? role.charAt(0).toUpperCase() + role.slice(1) : 'Member';
  });
  readonly showNotifications = computed(
    () => this.resolvedRole() === 'student' || this.resolvedRole() === 'teacher',
  );

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.drawerOpen()) {
      this.closeDrawer();
    }
  }

  toggleDrawer(): void {
    this.drawerOpen.update((open) => !open);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  async toggleNotifications(): Promise<void> {
    const next = !this.notificationsOpen();
    this.notificationsOpen.set(next);
    if (next) {
      await this.loadNotifications();
    }
  }

  async loadNotifications(): Promise<void> {
    const role = this.resolvedRole();
    if (!['student', 'teacher'].includes(role)) return;
    this.notificationError.set(false);
    try {
      const response = await this.api.get<{ notifications?: BorrowerNotification[]; unread_count?: number }>(
        `/scan2borrow/api/${role}/notifications`,
      );
      const data = response.data ?? {};
      this.notifications.set(Array.isArray(data.notifications) ? data.notifications : []);
      this.unreadCount.set(Number(data.unread_count) || 0);
    } catch {
      this.notificationError.set(true);
    }
  }

  async markRead(notificationId: number | string): Promise<void> {
    const role = this.resolvedRole();
    await this.api.post(`/scan2borrow/api/${role}/notifications`, {
      action: 'read',
      notification_id: String(notificationId),
    });
    await this.loadNotifications();
  }

  async markAllRead(): Promise<void> {
    const role = this.resolvedRole();
    await this.api.post(`/scan2borrow/api/${role}/notifications`, { action: 'read_all' });
    await this.loadNotifications();
  }
}
