import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { CopyAuditEvent, CopyHistoryCopy } from '../../models/staff.models';

@Component({
  selector: 'app-copy-history-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Copy History">
      <div class="copy-history-page">
        <div class="page-head">
          <div>
            <h2>Physical copy record</h2>
            <p>Scan a barcode to review acquisition, circulation, status, printing, and archival actions.</p>
          </div>
        </div>

        <form id="copy-history-form" class="copy-history-form" (ngSubmit)="lookup()">
          <input
            id="copy-history-barcode"
            name="barcode"
            autocomplete="off"
            placeholder="Enter copy barcode"
            aria-label="Copy barcode"
            [(ngModel)]="barcode"
          />
          <button type="submit">View history</button>
        </form>

        <div
          id="copy-history-status"
          class="copy-history-status"
          role="status"
          [attr.data-state]="statusState()"
        >
          {{ statusMessage() }}
        </div>

        @if (copy(); as c) {
          <section id="copy-history-copy" class="copy-history-copy" aria-label="Physical copy details">
            <div class="copy-history-copy__title">
              <h2 id="copy-history-title">{{ c.title || 'Untitled book' }}</h2>
              <p id="copy-history-author">{{ c.author || 'Author not recorded' }}</p>
            </div>
            <dl class="copy-history-copy__field">
              <dt>Barcode</dt>
              <dd id="copy-history-barcode-value">{{ c.barcode || barcode }}</dd>
            </dl>
            <dl class="copy-history-copy__field">
              <dt>Accession</dt>
              <dd id="copy-history-accession">{{ c.accession_no || '—' }}</dd>
            </dl>
            <dl class="copy-history-copy__field">
              <dt>Current status</dt>
              <dd id="copy-history-current-status">{{ c.status || '—' }}</dd>
            </dl>
            <dl class="copy-history-copy__field">
              <dt>Location</dt>
              <dd id="copy-history-location">{{ c.location || '—' }}</dd>
            </dl>
          </section>
        }

        @if (events().length > 0) {
          <section id="copy-history-timeline" class="copy-history-events" aria-label="Audit timeline">
            @for (ev of events(); track ev.id) {
              <article class="copy-history-event">
                <span class="copy-history-event__marker" aria-hidden="true"></span>
                <div class="copy-history-event__content">
                  <div class="copy-history-event__heading">
                    <h3>{{ ev.label || ev.type || ev.event_type || 'Audit event' }}</h3>
                    <time>{{ ev.occurred_at || '' }}</time>
                  </div>
                  <p class="copy-history-event__actor">{{ ev.actor || 'Actor not recorded' }}</p>
                  @if (ev.from_status || ev.to_status) {
                    <p class="copy-history-event__transition">
                      {{ ev.from_status || '—' }} &rarr; {{ ev.to_status || '—' }}
                    </p>
                  }
                  @if (ev.reason || ev.notes) {
                    <p class="copy-history-event__reason">Reason: {{ ev.reason || ev.notes }}</p>
                  }
                </div>
              </article>
            }
          </section>
        }
      </div>
    </app-shell>
  `,
})
export class CopyHistoryComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  barcode = '';
  readonly copy = signal<CopyHistoryCopy | null>(null);
  readonly events = signal<CopyAuditEvent[]>([]);
  readonly statusMessage = signal('Enter or scan a copy barcode.');
  readonly statusState = signal<'idle' | 'loading' | 'empty' | 'error' | 'success'>('idle');

  ngOnInit(): void {
    const initial = this.route.snapshot?.queryParamMap?.get('barcode') || '';
    if (initial.trim()) {
      this.barcode = initial.trim();
      void this.lookup(false);
    }
  }

  async lookup(syncUrl = true): Promise<void> {
    const value = this.barcode.trim();
    if (!value) {
      this.copy.set(null);
      this.events.set([]);
      this.statusState.set('error');
      this.statusMessage.set('Enter or scan a copy barcode.');
      return;
    }

    this.statusState.set('loading');
    this.statusMessage.set('Loading copy history...');
    this.copy.set(null);
    this.events.set([]);

    try {
      const response = await this.api.get<{ copy?: CopyHistoryCopy; events?: CopyAuditEvent[]; history?: CopyAuditEvent[] }>(
        '/scan2borrow/api/staff/copy-history',
        { barcode: value },
      );
      const data = response.data ?? {};
      const copyData = data.copy ?? null;
      const list = Array.isArray(data.events)
        ? data.events
        : Array.isArray(data.history)
          ? data.history
          : [];

      this.copy.set(copyData);
      this.events.set(list);

      if (syncUrl) {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { barcode: value },
          replaceUrl: true,
        });
      }

      if (!list.length) {
        this.statusState.set('empty');
        this.statusMessage.set('No recorded audit events for this copy.');
      } else {
        this.statusState.set('success');
        this.statusMessage.set(`${list.length} recorded event${list.length === 1 ? '' : 's'}.`);
      }
    } catch (error) {
      this.copy.set(null);
      this.events.set([]);
      this.statusState.set('error');
      this.statusMessage.set(error instanceof Error ? error.message : 'Copy history could not be loaded.');
    }
  }
}
