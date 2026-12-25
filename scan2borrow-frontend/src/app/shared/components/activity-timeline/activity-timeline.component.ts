import { Component, input } from '@angular/core';

export interface ActivityRow {
  type?: string;
  label?: string;
  details?: string;
  title?: string;
  transaction_code?: string;
  occurred_at?: string;
  status?: string;
}

@Component({
  selector: 'app-activity-timeline',
  template: `
    @if (error()) {
      <p class="{{ classPrefix() }}__state {{ classPrefix() }}__state--error">{{ error() }}</p>
    } @else if (rows().length === 0) {
      <p class="{{ classPrefix() }}__state">No account activity yet.</p>
    } @else {
      <div
        class="{{ classPrefix() }}__list borrower-activity__list"
        [class.is-compact]="compact()"
      >
        @for (row of rows(); track $index) {
          <article class="rec {{ classPrefix() }}__item borrower-activity__item">
            <div class="rec-cover activity-rec-cover">{{ activityMarker(row.type) }}</div>
            <div class="{{ classPrefix() }}__body flex-grow-1">
              <strong class="rec-t {{ classPrefix() }}__label">{{ row.label || 'Account activity' }}</strong>
              <div class="rec-m {{ classPrefix() }}__details">
                {{ row.details || row.title || row.transaction_code || '' }}
              </div>
              @if (row.occurred_at) {
                <time
                  class="rec-m {{ classPrefix() }}__time activity-rec-time"
                  [attr.datetime]="row.occurred_at"
                >
                  {{ formatDate(row.occurred_at) }}
                </time>
              }
            </div>
            @if (row.status) {
              <span class="badge bg-light text-muted border activity-rec-status">{{ row.status }}</span>
            }
          </article>
        }
      </div>
    }
  `,
})
export class ActivityTimelineComponent {
  readonly rows = input<ActivityRow[]>([]);
  readonly compact = input<boolean>(false);
  readonly error = input<string>('');
  readonly classPrefix = input<string>('borrower-activity');

  activityMarker(type?: string): string {
    const marker = String(type || 'A').replace(/[^a-z]/gi, '').slice(0, 1).toUpperCase();
    return marker || 'A';
  }

  formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
      ? value
      : date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  }
}
