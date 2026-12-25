import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ConfirmationService } from '../../../core/services/confirmation.service';

export interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  host: {
    class: 'sidebar',
    id: 'app-sidebar',
    '[class.is-open]': 'isOpen()',
  },
  template: `
    <div class="sidebar-brand">
      <span class="brand-mark">&#128218;</span><span>Scan2Borrow</span>
    </div>
    <nav class="sidebar-nav" [attr.aria-label]="navAriaLabel()">
      @for (item of items(); track item.path) {
        <a
          [routerLink]="item.path"
          routerLinkActive="active"
          [attr.data-nav-path]="item.path"
          (click)="navigate.emit()"
        >
          <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span>{{ item.label }}
        </a>
      }
      <a
        href="/scan2borrow/logout"
        class="nav-logout"
        data-confirm-action="logout"
        (click)="confirmLogout($event)"
      >
        <span class="nav-icon" aria-hidden="true">&#9211;</span>Logout
      </a>
    </nav>
  `,
})
export class AppNavbarComponent {
  private readonly confirmation = inject(ConfirmationService);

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
        { path: '/student/settings', label: 'Settings', icon: '\u2699' },
        { path: '/student/dashboard', label: 'My Dashboard', icon: '\u{1F3E0}' },
        { path: '/student/search', label: 'Search Books', icon: '\u{1F50D}' },
        { path: '/student/history', label: 'My History', icon: '\u{1F4DC}' },
        { path: '/student/activity', label: 'Activity Logs', icon: '' },
      ];
    }

    if (role === 'teacher') {
      return [
        { path: '/teacher/settings', label: 'Settings', icon: '\u2699' },
        { path: '/teacher/dashboard', label: 'My Dashboard', icon: '\u{1F3E0}' },
        { path: '/teacher/borrow', label: 'Borrow Books', icon: '\u{1F50D}' },
        { path: '/teacher/history', label: 'Borrowing History', icon: '\u{1F4DC}' },
        { path: '/teacher/activity', label: 'Activity Logs', icon: '' },
      ];
    }

    if (role === 'admin' && profile === 'library_aide') {
      return [
        { path: '/staff/aide/dashboard', label: 'Dashboard', icon: '\u25A0' },
        { path: '/staff/circulation', label: 'Circulation', icon: '\u{1F4B3}' },
        { path: '/staff/students', label: 'Borrowers', icon: '\u{1F464}' },
        { path: '/staff/books', label: 'Inventory', icon: '\u{1F4DA}' },
        { path: '/staff/reports', label: 'Reports', icon: '\u{1F4CB}' },
        { path: '/staff/notify', label: 'Notifications', icon: '\u{1F514}' },
      ];
    }

    if (role === 'admin' || role === 'librarian') {
      const list: NavItem[] = [
        { path: '/staff/dashboard', label: 'Dashboard', icon: '\u{1F4CA}' },
        { path: '/staff/books', label: 'Book Inventory', icon: '\u{1F4DA}' },
        { path: '/staff/copy-history', label: 'Copy History', icon: '' },
        { path: '/staff/circulation', label: 'Circulation', icon: '\u{1F4B3}' },
        { path: '/staff/students', label: 'Borrowers', icon: '\u{1F464}' },
        { path: '/staff/overdue', label: 'Overdue', icon: '\u26A0' },
        { path: '/staff/reports', label: 'Reports', icon: '\u{1F4CB}' },
        { path: '/staff/guest-requests', label: 'Guest Requests', icon: '\u{1F4CB}' },
        { path: '/admin/staff', label: 'Staff', icon: '\u{1F451}' },
      ];
      if (role === 'admin') {
        list.push({ path: '/admin/api-docs', label: 'API Docs', icon: '\u{1F4C4}' });
      }
      return list;
    }

    if (role === 'guest') {
      return [
        { path: '/guest/dashboard', label: 'My Dashboard', icon: '\u{1F3E0}' },
        { path: '/guest/profile', label: 'Settings', icon: '\u{1F464}' },
        { path: '/guest/browse', label: 'Browse Books', icon: '\u{1F50D}' },
        { path: '/guest/borrowed', label: 'Borrowed Books', icon: '\u{1F4DA}' },
        { path: '/guest/history', label: 'Borrowing History', icon: '\u{1F4DC}' },
        { path: '/guest/pass', label: 'Government ID', icon: '\u{1F39F}' },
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
