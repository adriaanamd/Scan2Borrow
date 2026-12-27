import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { INSTITUTIONAL_TOKENS } from '../../../core/theme/institutional-tokens';
import { UiIconComponent } from '../ui-icon/ui-icon.component';

export interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, UiIconComponent],
  host: {
    class: 'sidebar',
    id: 'app-sidebar',
    '[class.is-open]': 'isOpen()',
  },
  template: `
    <div class="sidebar-brand">
      <span class="brand-mark" aria-hidden="true">S2B</span>
      <div class="sidebar-brand-copy">
        <span class="sidebar-brand-title">Scan2Borrow</span>
        <span class="sidebar-brand-subtitle">Library System</span>
      </div>
    </div>
    <nav class="sidebar-nav" [attr.aria-label]="navAriaLabel()">
      @for (item of items(); track item.path) {
        <a
          [routerLink]="item.path"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [attr.data-nav-path]="item.path"
          (click)="navigate.emit()"
        >
          <span class="nav-icon" aria-hidden="true"><app-ui-icon [name]="item.icon" /></span>
          <span>{{ item.label }}</span>
        </a>
      }
      <a
        href="/scan2borrow/logout"
        class="nav-logout"
        data-confirm-action="logout"
        (click)="confirmLogout($event)"
      >
        <span class="nav-icon" aria-hidden="true"><app-ui-icon name="logout" /></span>
        <span>Logout</span>
      </a>
    </nav>
    <div class="sidebar-institution-meta">
      <div>{{ institutionName }}</div>
    </div>
  `,
})
export class AppNavbarComponent {
  private readonly confirmation = inject(ConfirmationService);
  readonly institutionName = INSTITUTIONAL_TOKENS.institutionName;

  readonly role = input<string>('');
  readonly accessProfile = input<string>('');
  readonly isOpen = input<boolean>(false);
  readonly navigate = output<void>();

  readonly navAriaLabel = computed(() =>
    this.role() === 'admin' && this.accessProfile() === 'library_aide'
      ? 'Library aide navigation'
      : 'Primary navigation',
  );

  readonly items = computed<NavItem[]>(() => {
    const role = this.role();
    const profile = this.accessProfile();

    if (role === 'student') {
      return [
        { path: '/student/settings', label: 'Settings', icon: 'settings' },
        { path: '/student/dashboard', label: 'My Dashboard', icon: 'dashboard' },
        { path: '/student/search', label: 'Search Books', icon: 'search' },
        { path: '/student/history', label: 'My History', icon: 'history' },
        { path: '/student/activity', label: 'Activity Logs', icon: 'clock' },
      ];
    }

    if (role === 'teacher') {
      return [
        { path: '/teacher/settings', label: 'Settings', icon: 'settings' },
        { path: '/teacher/dashboard', label: 'My Dashboard', icon: 'dashboard' },
        { path: '/teacher/borrow', label: 'Borrow Books', icon: 'search' },
        { path: '/teacher/history', label: 'Borrowing History', icon: 'history' },
        { path: '/teacher/activity', label: 'Activity Logs', icon: 'clock' },
      ];
    }

    if (role === 'admin' && profile === 'library_aide') {
      return [
        { path: '/staff/aide/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { path: '/staff/circulation', label: 'Circulation', icon: 'circulation' },
        { path: '/staff/students', label: 'Borrowers', icon: 'users' },
        { path: '/staff/books', label: 'Inventory', icon: 'books' },
        { path: '/staff/reports', label: 'Reports', icon: 'report' },
        { path: '/staff/notify', label: 'Notifications', icon: 'bell' },
        { path: '/staff/settings', label: 'Settings', icon: 'settings' },
      ];
    }

    if (role === 'admin' || role === 'librarian') {
      const list: NavItem[] = [
        { path: '/staff/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { path: '/staff/books', label: 'Book Inventory', icon: 'books' },
        { path: '/staff/copy-history', label: 'Copy History', icon: 'history' },
        { path: '/staff/circulation', label: 'Circulation', icon: 'circulation' },
        { path: '/staff/students', label: 'Borrowers', icon: 'users' },
        { path: '/staff/overdue', label: 'Overdue', icon: 'warning' },
        { path: '/staff/reports', label: 'Reports', icon: 'report' },
        { path: '/staff/guest-requests', label: 'Guest Requests', icon: 'request' },
        { path: '/admin/staff', label: 'Staff', icon: 'staff' },
      ];
      if (role === 'admin') {
        list.push({ path: '/admin/api-docs', label: 'Developer', icon: 'docs' });
      }
      list.push({ path: '/staff/settings', label: 'Settings', icon: 'settings' });
      return list;
    }

    if (role === 'guest') {
      return [
        { path: '/guest/dashboard', label: 'My Dashboard', icon: 'dashboard' },
        { path: '/guest/profile', label: 'Settings', icon: 'settings' },
        { path: '/guest/browse', label: 'Browse Books', icon: 'search' },
        { path: '/guest/borrowed', label: 'Borrowed Books', icon: 'books' },
        { path: '/guest/history', label: 'Borrowing History', icon: 'history' },
        { path: '/guest/pass', label: 'Government ID', icon: 'pass' },
      ];
    }

    return [];
  });

  async confirmLogout(event: MouseEvent): Promise<void> {
    event.preventDefault();
    const accepted = await this.confirmation.confirm({
      title: 'Log out?',
      message: 'Are you sure you want to log out?',
      confirmLabel: 'Log out',
      confirmClass: 'btn-danger',
      onConfirm: () => {
        globalThis.location.href = '/scan2borrow/logout';
      },
    });
    if (accepted) {
      this.navigate.emit();
    }
  }
}
