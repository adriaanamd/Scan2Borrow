import { Component, computed, effect, HostListener, input, output, signal } from '@angular/core';
import { NormalizedBook } from '../../../features/student/models/student.models';
import { buildApaLikeCitation } from '../../utils/catalog-discovery';
import { BookCoverComponent } from '../book-cover/book-cover.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { UiIconComponent } from '../ui-icon/ui-icon.component';

@Component({
  selector: 'app-book-detail-drawer',
  imports: [BookCoverComponent, StatusBadgeComponent, UiIconComponent],
  template: `
    @if (book(); as item) {
      <div class="opac-drawer-backdrop" (click)="closed.emit()" aria-hidden="true"></div>
      <aside
        class="opac-drawer"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'opac-drawer-title-' + item.id"
      >
        <header class="opac-drawer__header">
          <span class="opac-drawer__eyebrow">Catalog record</span>
          <button
            type="button"
            class="opac-icon-btn"
            aria-label="Close book details"
            (click)="closed.emit()"
          >
            <app-ui-icon name="close" size="sm" />
          </button>
        </header>

        <div class="opac-drawer__body">
          <div class="opac-drawer__hero">
            <app-book-cover [book]="item" size="lg" />
            <div class="opac-drawer__heading">
              @if (item.category) {
                <button
                  type="button"
                  class="opac-chip opac-chip--category mb-2"
                  (click)="filterCategory.emit(item.category)"
                >
                  {{ item.category }}
                </button>
              }
              <h2 class="opac-drawer__title" [id]="'opac-drawer-title-' + item.id">{{ item.title }}</h2>
              <button
                type="button"
                class="opac-drawer__author-link"
                [disabled]="item.author === 'Unknown author'"
                (click)="filterAuthor.emit(item.author)"
              >
                {{ item.author }}
              </button>
              <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                <app-status-badge [status]="item.availableQuantity > 0 ? 'Available' : item.status" />
                @if (item.alreadyBorrowed) {
                  <span class="inst-badge inst-badge--primary">Currently borrowed by you</span>
                }
                @if (waitlisted()) {
                  <span class="inst-badge inst-badge--warning">On your hold list</span>
                }
              </div>
              @if (reason()) {
                <div class="opac-reason-pill mt-2">
                  <app-ui-icon name="sparkles" size="sm" />
                  <span>{{ reason() }}</span>
                </div>
              }
            </div>
          </div>

          <section class="opac-drawer__panel" aria-label="Availability breakdown">
            <div class="d-flex justify-content-between align-items-baseline mb-2">
              <strong>Copy availability</strong>
              <span class="small text-muted tabular-nums">
                {{ item.availableQuantity }} of {{ item.quantity }} available
              </span>
            </div>
            <div class="opac-avail-bar" aria-hidden="true">
              <div class="opac-avail-bar__fill" [style.width.%]="availabilityPercent()"></div>
            </div>
            <div class="opac-avail-stats">
              <div><span class="opac-avail-stats__num text-success">{{ item.availableQuantity }}</span><span class="opac-avail-stats__label">Available</span></div>
              <div><span class="opac-avail-stats__num">{{ item.borrowedQuantity }}</span><span class="opac-avail-stats__label">Borrowed</span></div>
              <div><span class="opac-avail-stats__num">{{ item.reservedQuantity }}</span><span class="opac-avail-stats__label">Reserved</span></div>
              <div><span class="opac-avail-stats__num">{{ item.quantity }}</span><span class="opac-avail-stats__label">Total</span></div>
            </div>
          </section>

          <section class="opac-drawer__panel opac-shelf-finder" aria-label="Where to find this book">
            <div class="opac-shelf-finder__head">
              <app-ui-icon name="location" size="sm" />
              <strong>Where to find it</strong>
            </div>
            @if (item.locationLabel) {
              <div class="opac-shelf-finder__grid">
                <div><span>Floor</span><strong>{{ item.floor || '—' }}</strong></div>
                <div><span>Section</span><strong>{{ item.section || '—' }}</strong></div>
                <div><span>Shelf</span><strong>{{ item.shelf || '—' }}</strong></div>
                <div><span>Row</span><strong>{{ item.row || '—' }}</strong></div>
              </div>
            } @else {
              <p class="small text-muted mb-0">Shelf location not yet assigned. Ask at the circulation desk.</p>
            }
          </section>

          <section class="opac-drawer__section">
            <h3 class="opac-drawer__section-title">About this title</h3>
            <p class="opac-drawer__description">
              {{ item.description || 'No synopsis has been added for this catalog record yet.' }}
            </p>
            <dl class="opac-meta-list">
              <div><dt>Publisher</dt><dd>{{ item.publisher || '—' }}</dd></div>
              <div><dt>ISBN</dt><dd class="tabular-nums">{{ item.isbn || '—' }}</dd></div>
              @if (item.publicationYear) {
                <div><dt>Year</dt><dd class="tabular-nums">{{ item.publicationYear }}</dd></div>
              }
              <div><dt>Catalog ID</dt><dd class="tabular-nums">#{{ item.id }}</dd></div>
            </dl>
          </section>

          @if (item.keywords.length > 0) {
            <section class="opac-drawer__section">
              <h3 class="opac-drawer__section-title">Subjects &amp; keywords</h3>
              <div class="d-flex flex-wrap gap-2">
                @for (kw of item.keywords; track kw) {
                  <button type="button" class="opac-chip" (click)="searchKeyword.emit(kw)">
                    {{ kw }}
                  </button>
                }
              </div>
            </section>
          }

          <section class="opac-drawer__section">
            <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
              <h3 class="opac-drawer__section-title mb-0">Quick citation</h3>
              <button type="button" class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" (click)="copyCitation(item)">
                <app-ui-icon name="copy" size="sm" />
                <span>{{ copied() ? 'Copied' : 'Copy' }}</span>
              </button>
            </div>
            <p class="opac-citation mb-0">{{ citation() }}</p>
          </section>

          @if (similarBooks().length > 0) {
            <section class="opac-drawer__section">
              <div class="d-flex align-items-baseline justify-content-between gap-2 mb-2">
                <h3 class="opac-drawer__section-title mb-0">More like this</h3>
                <span class="small text-muted">Similar topic &amp; author</span>
              </div>
              <div class="opac-similar-list">
                @for (sim of similarBooks(); track sim.id) {
                  <button type="button" class="opac-similar-item" (click)="selectBook.emit(sim)">
                    <app-book-cover [book]="sim" size="sm" />
                    <div class="opac-similar-item__copy">
                      <strong>{{ sim.title }}</strong>
                      <span>{{ sim.author }}</span>
                      <span class="opac-similar-item__avail" [class.is-available]="sim.availableQuantity > 0">
                        {{ sim.availableQuantity > 0 ? sim.availableQuantity + ' available' : 'Hold queue' }}
                      </span>
                    </div>
                  </button>
                }
              </div>
            </section>
          }
        </div>

        <footer class="opac-drawer__footer">
          @if (item.alreadyBorrowed) {
            <div class="w-100 text-center small fw-semibold text-primary">
              You currently have an active copy of this title.
            </div>
          } @else if (item.availableQuantity > 0 && role() === 'teacher') {
            <div class="opac-qty-stepper" aria-label="Copies to add">
              <button type="button" class="btn btn-outline-secondary btn-sm" (click)="stepQty(-1)" [disabled]="qty() <= 1" aria-label="Decrease quantity">&minus;</button>
              <span class="tabular-nums fw-semibold">{{ qty() }}</span>
              <button type="button" class="btn btn-outline-secondary btn-sm" (click)="stepQty(1)" [disabled]="qty() >= item.availableQuantity" aria-label="Increase quantity">+</button>
            </div>
            <button
              type="button"
              class="btn btn-accent flex-grow-1"
              (click)="addToCart.emit({ book: item, quantity: qty() })"
            >
              Add {{ qty() }} {{ qty() === 1 ? 'copy' : 'copies' }} to Cart
            </button>
          } @else if (item.availableQuantity > 0) {
            <button
              type="button"
              class="btn btn-primary w-100"
              [disabled]="busy()"
              (click)="borrowBook.emit(item)"
            >
              {{ busy() ? 'Requesting…' : 'Borrow this book' }}
            </button>
          } @else if (waitlisted()) {
            <button type="button" class="btn btn-outline-secondary w-100" disabled>Already on hold queue</button>
          } @else {
            <button
              type="button"
              class="btn btn-outline-primary w-100"
              [disabled]="busy()"
              (click)="joinHold.emit(item)"
            >
              {{ busy() ? 'Joining…' : 'Join Hold Queue' }}
            </button>
          }
        </footer>
      </aside>
    }
  `,
})
export class BookDetailDrawerComponent {
  readonly book = input<NormalizedBook | null>(null);
  readonly role = input<'student' | 'teacher'>('student');
  readonly waitlisted = input(false);
  readonly busy = input(false);
  readonly reason = input('');
  readonly similarBooks = input<NormalizedBook[]>([]);

  readonly closed = output<void>();
  readonly borrowBook = output<NormalizedBook>();
  readonly addToCart = output<{ book: NormalizedBook; quantity: number }>();
  readonly joinHold = output<NormalizedBook>();
  readonly selectBook = output<NormalizedBook>();
  readonly filterCategory = output<string>();
  readonly filterAuthor = output<string>();
  readonly searchKeyword = output<string>();

  readonly qty = signal(1);
  readonly copied = signal(false);

  constructor() {
    effect(() => {
      this.book();
      this.qty.set(1);
      this.copied.set(false);
    });
  }

  readonly availabilityPercent = computed(() => {
    const item = this.book();
    if (!item || item.quantity <= 0) return 0;
    return Math.min(100, Math.round((item.availableQuantity / item.quantity) * 100));
  });

  readonly citation = computed(() => {
    const item = this.book();
    return item ? buildApaLikeCitation(item) : '';
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.book()) {
      this.closed.emit();
    }
  }

  stepQty(delta: number): void {
    const max = this.book()?.availableQuantity ?? 1;
    this.qty.update((current) => Math.max(1, Math.min(max, current + delta)));
  }

  async copyCitation(book: NormalizedBook): Promise<void> {
    const text = buildApaLikeCitation(book);
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
    } catch {
      // ignore clipboard restrictions in headless/test environments
    }
    this.copied.set(true);
    globalThis.setTimeout(() => this.copied.set(false), 2000);
  }
}
