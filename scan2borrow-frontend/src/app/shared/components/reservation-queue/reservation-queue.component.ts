import { Component, inject, input, output, signal } from '@angular/core';
import { BorrowerRole } from '../../../core/services/renewal.service';
import { ReservationService } from '../../../core/services/reservation.service';

export interface HoldItem {
  id: number | string;
  title?: string;
  author?: string;
  queue_position?: number;
  status?: string;
  status_label?: string;
  hold_expires_at?: string;
}

@Component({
  selector: 'app-reservation-queue',
  template: `
    @if (error()) {
      <section class="reservation-queue reservation-queue--error">
        <p>Holds are unavailable right now. Please try again.</p>
      </section>
    } @else if (loading()) {
      <section class="reservation-queue">
        <p class="reservation-queue__loading">Loading holds…</p>
      </section>
    } @else if (holds().length === 0) {
      <section class="reservation-queue">
        <div class="reservation-queue__header">
          <span class="reservation-queue__eyebrow">Circulation</span>
          <h2>Your holds</h2>
        </div>
        <p class="reservation-queue__empty">You are not waiting for any unavailable titles.</p>
      </section>
    } @else {
      <section class="reservation-queue">
        <div class="reservation-queue__header">
          <span class="reservation-queue__eyebrow">Circulation</span>
          <h2>Your holds</h2>
          <p>Fair queue order, with a 24-hour collection window when a copy becomes available.</p>
        </div>
        <div class="reservation-queue__list">
          @for (hold of holds(); track hold.id) {
            <article class="reservation-queue__item">
              <div class="reservation-queue__rail">
                <span class="reservation-queue__node">{{ formatPosition(hold.queue_position) }}</span>
              </div>
              <div class="reservation-queue__content">
                <p class="reservation-queue__position">
                  {{ (hold.queue_position || 0) > 0 ? 'Queue ' + formatPosition(hold.queue_position) : 'Hold' }}
                </p>
                <h3>{{ hold.title }}</h3>
                <p class="reservation-queue__author">{{ hold.author || 'Author unavailable' }}</p>
                <span class="reservation-queue__status">{{ hold.status_label || hold.status || 'Pending' }}</span>
                @if (hold.hold_expires_at) {
                  <p class="reservation-queue__expiry">Collect by {{ hold.hold_expires_at }}</p>
                }
                <div class="reservation-queue__actions">
                  @if (hold.status === 'offered') {
                    <button
                      type="button"
                      class="reservation-queue__button reservation-queue__button--primary"
                      [disabled]="busyId() === hold.id"
                      (click)="act(hold.id, 'claim')"
                    >
                      Claim hold
                    </button>
                  }
                  @if (canCancel(hold.status)) {
                    <button
                      type="button"
                      class="reservation-queue__button"
                      [disabled]="busyId() === hold.id"
                      (click)="act(hold.id, 'cancel')"
                    >
                      Cancel
                    </button>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      </section>
    }
  `,
})
export class ReservationQueueComponent {
  private readonly service = inject(ReservationService);

  readonly role = input<BorrowerRole>('student');
  readonly changed = output<void>();

  readonly holds = signal<HoldItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly busyId = signal<number | string | null>(null);

  async load(): Promise<HoldItem[]> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const response = await this.service.list(this.role());
      const data = response?.data as { holds?: HoldItem[] } | undefined;
      const items = Array.isArray(data?.holds) ? data.holds : [];
      this.holds.set(items);
      return items;
    } catch {
      this.error.set(true);
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  async act(holdId: number | string, action: string): Promise<void> {
    this.busyId.set(holdId);
    try {
      await this.service.action(this.role(), holdId, action);
      await this.load();
      this.changed.emit();
    } finally {
      this.busyId.set(null);
    }
  }

  formatPosition(position?: number): string {
    const num = Number(position || 0);
    return num > 0 ? String(num).padStart(2, '0') : '—';
  }

  canCancel(status?: string): boolean {
    return status === 'queued' || status === 'offered' || status === 'claimed';
  }
}
