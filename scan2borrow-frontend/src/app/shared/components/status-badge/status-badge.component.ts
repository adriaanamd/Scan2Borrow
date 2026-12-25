import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="inst-badge inst-badge--{{ variant() }}">
      <span class="inst-badge__dot" aria-hidden="true"></span>
      <span>{{ status() || 'Unknown' }}</span>
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input<string>('');

  readonly variant = computed(() => {
    const normalized = String(this.status() || '').trim().toLowerCase();
    if (['available', 'returned', 'approved', 'fulfilled', 'active', 'ready'].includes(normalized)) {
      return 'success';
    }
    if (['overdue', 'rejected', 'expired', 'lost', 'damaged'].includes(normalized)) {
      return 'danger';
    }
    if (['pending', 'queued', 'offered', 'requested', 'review', 'unprinted'].includes(normalized)) {
      return 'warning';
    }
    if (['borrowed', 'claimed', 'checked out', 'printed'].includes(normalized)) {
      return 'primary';
    }
    return 'neutral';
  });
}
