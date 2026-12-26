import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso } from '../../../../core/utils/formatters';
import { resolveMediaUrl } from '../../../../core/utils/media';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import {
  BookReportData,
  BorrowerSummary,
  CirculationLoan,
  CirculationRequestedBook,
  CirculationSummary,
} from '../../models/staff.models';
import { StaffBookReportService } from '../../services/staff-admin.services';
import {
  clearCirculationHandoff,
  readCirculationHandoff,
  StaffCirculationService,
} from '../../services/staff-operations.services';

@Component({
  selector: 'app-staff-circulation-page',
  imports: [FormsModule, AppShellComponent, EmptyStateComponent],
  template: `
    <app-shell title="Circulation">
      <div class="circulation-page">
        <div class="page-head circulation-head">
          <div>
            <p class="circulation-kicker">Desk operations</p>
            <h2>Circulation Desk</h2>
            <p>Scan borrower IDs and physical copy barcodes to check out, review requests, or process returns.</p>
          </div>
        </div>

        <form id="circulation-borrower-form" class="circulation-id-form" (ngSubmit)="lookupBorrower()">
          <div>
            <label for="circulation-borrower-barcode">Borrower ID Barcode</label>
            <input
              id="circulation-borrower-barcode"
              name="borrower_barcode"
              placeholder="Scan or enter borrower ID barcode"
              required
              [(ngModel)]="borrowerBarcode"
            />
          </div>
          <button type="submit" class="circulation-primary">Lookup Borrower</button>
          @if (borrower()) {
            <button type="button" class="circulation-secondary" (click)="clearSession()">Clear</button>
          }
        </form>

        @if (feedback()) {
          <div
            id="circulation-status"
            class="circulation-status"
            role="status"
            [attr.data-state]="errorState() ? 'error' : 'success'"
          >
            {{ feedback() }}
          </div>
        }

        @if (borrower(); as b) {
          <section id="circulation-borrower" class="circulation-section">
            <div class="circulation-borrower-card">
              <div class="circulation-avatar" id="circulation-borrower-photo">
                @if (mediaUrl(b.photo || b.photo_path)) {
                  <img [src]="mediaUrl(b.photo || b.photo_path)" alt="Borrower profile photo" />
                } @else {
                  <span aria-hidden="true">{{ initialsOf(b) }}</span>
                }
              </div>
              <div class="circulation-borrower-card__identity">
                <div class="circulation-borrower__label">Active Borrower</div>
                <h3 id="circulation-borrower-name">{{ b.name || b.full_name || 'Borrower' }}</h3>
                <p>
                  <span id="circulation-borrower-id">{{ b.barcode || '' }}</span>
                  <span class="circulation-separator">&middot;</span>
                  <span id="circulation-borrower-role">{{ b.role || 'member' }}</span>
                </p>
              </div>
              <dl class="circulation-borrower__metric">
                <dt>Active Loans</dt>
                <dd id="circulation-borrower-active">{{ activeLoanCount() }}</dd>
              </dl>
              <div class="circulation-borrower__profile-fields">
                <div>
                  <span>Course / Department</span>
                  <strong>{{ b.course || b.department || '—' }}</strong>
                </div>
                <div>
                  <span>Year / Position</span>
                  <strong>{{ b.year_level || b.position || '—' }}</strong>
                </div>
                <div>
                  <span>Total Fines</span>
                  <strong id="circulation-borrower-fine">{{ peso(summary().total_fine || 0) }}</strong>
                </div>
                <div>
                  <span>Account Status</span>
                  <strong id="circulation-borrower-status">{{ b.status || 'Active' }}</strong>
                </div>
              </div>
            </div>
          </section>

          <section id="circulation-requested-section" class="circulation-section">
            <div class="circulation-section__heading">
              <div>
                <span class="circulation-section__number">01</span>
                <h2>Pending Requests</h2>
              </div>
              <span class="circulation-count" id="circulation-requested-count">{{ requestedBooks().length }}</span>
            </div>
            <p class="circulation-section__description">Approve or reject pending borrow and return verification requests for this borrower.</p>
            <div id="circulation-requested-books" class="circulation-request-list">
              @if (requestedBooks().length === 0) {
                <p class="circulation-empty">No pending borrow or return requests for this borrower.</p>
              } @else {
                @for (req of requestedBooks(); track requestKey(req)) {
                  <article class="circulation-request-card" data-circulation-request-card>
                    <div class="circulation-book-mark" aria-hidden="true">&#128218;</div>
                    <div class="circulation-request-card__body">
                      <h3>{{ req.title || req.book_title || 'Requested book' }}</h3>
                      <p>{{ req.author ? 'By ' + req.author : 'Author not provided' }}</p>
                      <small>{{ (req.requested_at || req.requested_date) ? 'Requested: ' + (req.requested_at || req.requested_date) : 'Request date not provided' }}</small>
                      <div class="circulation-request-card__dates">
                        <span><strong>Due date:</strong> {{ fmtDate(req.due_date) || 'Not set' }}</span>
                        <span><strong>Return date:</strong> {{ fmtDate(req.return_date) || (req.request_type === 'return' ? 'Pending verification' : 'Not returned') }}</span>
                      </div>
                    </div>
                    <span class="circulation-badge circulation-badge--pending">
                      {{ req.request_type === 'return' ? 'Return verification pending' : 'Pending borrow request' }}
                    </span>
                    @if (req.request_type === 'return') {
                      <label class="circulation-request-card__note">
                        <span>Decision note</span>
                        <input
                          type="text"
                          maxlength="500"
                          placeholder="Required when rejecting"
                          [ngModel]="returnNotes[requestKey(req)] || ''"
                          (ngModelChange)="returnNotes[requestKey(req)] = $event"
                        />
                      </label>
                    }
                    <div class="circulation-request-card__actions">
                      <button type="button" class="circulation-approve" (click)="decideRequest(req, 'approve')">
                        {{ req.request_type === 'return' ? 'Approve return' : 'Approve' }}
                      </button>
                      <button type="button" class="circulation-reject" (click)="decideRequest(req, 'reject')">
                        {{ req.request_type === 'return' ? 'Reject return' : 'Reject' }}
                      </button>
                    </div>
                  </article>
                }
              }
            </div>
          </section>

          <section id="circulation-history-section" class="circulation-section">
            <div class="circulation-section__heading">
              <div>
                <span class="circulation-section__number">02</span>
                <h2>Borrowing History</h2>
              </div>
              <span class="circulation-count" id="circulation-history-count">{{ history().length }}</span>
            </div>
            <div class="circulation-history-tabs" role="tablist" aria-label="Filter borrowing history">
              <button
                type="button"
                role="tab"
                [class.is-active]="historyFilter() === 'all'"
                [attr.aria-selected]="historyFilter() === 'all'"
                (click)="historyFilter.set('all')"
              >
                All
              </button>
              <button
                type="button"
                role="tab"
                [class.is-active]="historyFilter() === 'returned'"
                [attr.aria-selected]="historyFilter() === 'returned'"
                (click)="historyFilter.set('returned')"
              >
                Returned
              </button>
            </div>
            <div id="circulation-history-list" class="circulation-history-list">
              @if (filteredHistory().length === 0) {
                <p class="circulation-empty">
                  No {{ historyFilter() === 'returned' ? 'returned books' : 'borrowed book history' }} for this borrower.
                </p>
              } @else {
                @for (row of filteredHistory(); track row.id ?? $index) {
                  <article class="circulation-history-card">
                    <div class="circulation-book-mark circulation-book-mark--history" aria-hidden="true">&#128214;</div>
                    <div class="circulation-history-card__body">
                      <h3>{{ row.title || 'Borrowed book' }}</h3>
                      <p>{{ row.author ? 'By ' + row.author : '' }}</p>
                      <small>
                        {{ row.borrow_date ? 'Borrowed: ' + fmtDate(row.borrow_date) : 'Borrow date not provided' }}
                        &middot;
                        {{ row.return_date ? 'Returned: ' + fmtDate(row.return_date) : (row.due_date ? 'Due: ' + fmtDate(row.due_date) : 'Return date not provided') }}
                      </small>
                    </div>
                    <span class="circulation-badge" [class]="'circulation-badge circulation-badge--' + statusClass(row.status)">
                      {{ row.status || 'Recorded' }}
                    </span>
                  </article>
                }
              }
            </div>
          </section>

          <section id="circulation-summary-section" class="circulation-section">
            <div class="circulation-summary">
              <div class="circulation-borrower__label">Account Summary</div>
              <div class="circulation-summary__grid">
                <div><span>Active</span><strong id="circulation-summary-active">{{ summary().active ?? 0 }}</strong></div>
                <div><span>Returned</span><strong id="circulation-summary-returned">{{ summary().returned ?? 0 }}</strong></div>
                <div><span>Overdue</span><strong id="circulation-summary-overdue">{{ summary().overdue ?? 0 }}</strong></div>
                <div><span>Total Fines</span><strong id="circulation-summary-fine">{{ peso(summary().total_fine || 0) }}</strong></div>
              </div>
            </div>
          </section>
        }

        @if (bookReport(); as br) {
          <section id="circulation-book-report-section" class="circulation-section">
            <div class="circulation-panel">
              <div class="circulation-panel__heading">
                <div>
                  <span class="circulation-panel__index">BOOK REPORT</span>
                  <h2 id="circulation-book-report-title">{{ br.book?.title || 'Book report' }}</h2>
                  <p class="small text-muted mb-0" id="circulation-book-report-meta">
                    {{ br.book?.author || 'Author not provided' }} &middot; {{ br.book?.category_name || 'Uncategorized' }}
                  </p>
                </div>
                <button type="button" class="circulation-secondary" (click)="bookReport.set(null)">Close</button>
              </div>
              <div class="circulation-summary__grid circulation-book-report__metrics">
                <div><span>Total Copies</span><strong>{{ br.summary?.total_copies ?? 0 }}</strong></div>
                <div><span>Available</span><strong>{{ br.summary?.available_copies ?? 0 }}</strong></div>
                <div><span>Borrowed</span><strong>{{ br.summary?.borrowed_copies ?? 0 }}</strong></div>
                <div><span>Reserved</span><strong>{{ br.summary?.reserved_copies ?? 0 }}</strong></div>
              </div>
              <div class="circulation-history-list mt-3">
                @if ((br.history || []).length === 0) {
                  <p class="circulation-empty">No circulation history recorded.</p>
                } @else {
                  @for (row of br.history; track $index) {
                    <article class="circulation-history-card">
                      <div class="circulation-book-mark circulation-book-mark--history" aria-hidden="true">&#128214;</div>
                      <div class="circulation-history-card__body">
                        <h3>{{ row.borrower || 'Unknown borrower' }}</h3>
                        <p>Copy: {{ row.copy_barcode || 'Copy barcode unavailable' }}</p>
                        <small>
                          Borrowed: {{ row.borrow_date || '—' }} &middot;
                          Due: {{ row.due_date || '—' }} &middot;
                          Returned: {{ row.return_date || 'Not returned' }} &middot;
                          Fine: {{ peso(row.fine_amount || 0) }}
                        </small>
                      </div>
                      <span class="circulation-badge" [class]="'circulation-badge circulation-badge--' + statusClass(row.status)">
                        {{ row.status || 'Recorded' }}
                      </span>
                    </article>
                  }
                }
              </div>
            </div>
          </section>
        }

        <div class="circulation-mode" role="tablist" aria-label="Circulation desk mode">
          <button
            type="button"
            class="circulation-mode__button"
            [class.is-active]="mode() === 'borrow'"
            [attr.aria-selected]="mode() === 'borrow'"
            role="tab"
            (click)="mode.set('borrow')"
          >
            Borrow Books
          </button>
          <button
            type="button"
            class="circulation-mode__button"
            [class.is-active]="mode() === 'return'"
            [attr.aria-selected]="mode() === 'return'"
            role="tab"
            (click)="mode.set('return')"
          >
            Return Books ({{ activeLoans().length }})
          </button>
        </div>

        <section class="circulation-section circulation-transaction">
          @if (mode() === 'borrow') {
            <div id="circulation-borrow-panel" class="circulation-panel">
              <div class="circulation-panel__heading">
                <div>
                  <span class="circulation-panel__index">BORROW QUEUE</span>
                  <h2>
                    Scan Copy Barcodes
                    <span class="badge bg-primary ms-2" data-queue-count="true">{{ queuedBarcodes().length }}</span>
                  </h2>
                </div>
                @if (queuedBarcodes().length > 0) {
                  <button type="button" class="circulation-secondary" (click)="clearQueue()">Clear queue</button>
                }
              </div>

              <form class="circulation-book-form" (ngSubmit)="addBookBarcode()">
                <div>
                  <label for="circulation-book-barcode">Physical Copy Barcode</label>
                  <input id="circulation-book-barcode" name="book_barcode" placeholder="Scan physical copy barcode" [(ngModel)]="bookBarcode" />
                </div>
                <button type="submit" class="circulation-secondary">Add Copy</button>
              </form>

              @if (queuedBarcodes().length === 0) {
                <app-empty-state
                  icon="circulation"
                  title="Queue is empty"
                  message="Scan one or more physical book copy barcodes to begin checkout."
                />
              } @else {
                <ul class="circulation-copy-list mt-3">
                  @for (code of queuedBarcodes(); track code) {
                    <li>
                      <code>{{ code }}</code>
                      <button type="button" (click)="removeBarcode(code)">Remove</button>
                    </li>
                  }
                </ul>
              }

              <div class="circulation-panel__footer mt-3">
                <div>
                  <label class="form-label small fw-semibold mb-1" for="circ-due">Due Date (optional)</label>
                  <input id="circ-due" type="date" name="due_date" [(ngModel)]="dueDate" />
                </div>
                <div class="d-flex gap-2">
                  <button
                    type="button"
                    class="circulation-secondary"
                    [disabled]="!borrower() || queuedBarcodes().length === 0"
                    (click)="showReviewModal.set(true)"
                  >
                    Review
                  </button>
                  <button
                    type="button"
                    class="circulation-primary"
                    [disabled]="!borrower() || queuedBarcodes().length === 0"
                    (click)="checkout()"
                  >
                    Complete Checkout
                  </button>
                </div>
              </div>
            </div>
          } @else {
            <div id="circulation-return-panel" class="circulation-panel">
              <div class="circulation-panel__heading">
                <div>
                  <span class="circulation-panel__index">RETURN QUEUE</span>
                  <h2>Process Returns</h2>
                </div>
                <span class="circulation-count">{{ selectedReturnKeys().size }} selected</span>
              </div>

              <form class="circulation-book-form" (ngSubmit)="selectReturnByBarcode()">
                <div>
                  <label for="circulation-return-book-barcode">Scan Copy Barcode to Return</label>
                  <input
                    id="circulation-return-book-barcode"
                    name="return_book_barcode"
                    placeholder="Scan active loan copy barcode"
                    [(ngModel)]="returnBarcode"
                  />
                </div>
                <button type="submit" class="circulation-secondary">Select Copy</button>
              </form>

              <div id="circulation-return-loans" class="circulation-loan-list mt-3">
                @if (activeLoans().length === 0) {
                  <p class="circulation-empty">Scan a borrower ID to load active loans.</p>
                } @else {
                  @for (loan of activeLoans(); track returnLoanKey(loan)) {
                    <div class="d-flex justify-content-between align-items-center border-bottom py-2 gap-2">
                      <label class="circulation-loan border-0 py-0 flex-grow-1 mb-0">
                        <input
                          type="checkbox"
                          [checked]="selectedReturnKeys().has(returnLoanKey(loan))"
                          (change)="toggleReturnLoan(loan, $event)"
                        />
                        <span>
                          <strong>{{ loan.title || 'Book copy' }}</strong>
                          <small>{{ loan.copy_barcode || loan.barcode || '' }} &middot; due {{ fmtDate(loan.due_date) || '—' }}</small>
                        </span>
                      </label>
                      <button type="button" class="btn btn-sm btn-outline-success" (click)="returnSingle(loan)">Return</button>
                    </div>
                  }
                }
              </div>

              <div class="circulation-panel__footer mt-3">
                <p>Select one or more active loans to process return together.</p>
                <button
                  type="button"
                  class="circulation-primary"
                  [disabled]="!borrower() || selectedReturnKeys().size === 0"
                  (click)="returnSelected()"
                >
                  Process Selected Returns
                </button>
              </div>
            </div>
          }
        </section>

        @if (showReviewModal()) {
          <div id="circulation-review-modal" class="circulation-review" role="dialog" aria-modal="true" aria-labelledby="circulation-review-title">
            <div class="circulation-review__card">
              <div class="circulation-review__head">
                <h2 id="circulation-review-title">Review Borrowing Draft</h2>
                <button type="button" class="btn-close" aria-label="Close" (click)="showReviewModal.set(false)"></button>
              </div>
              <p class="mt-2 mb-2">
                Confirm checkout of <strong>{{ queuedBarcodes().length }}</strong> copy/copies for
                <strong>{{ borrower()?.name || borrower()?.full_name || 'borrower' }}</strong>.
              </p>
              <ul id="circulation-review-items" class="circulation-copy-list">
                @for (code of queuedBarcodes(); track code) {
                  <li><code>{{ code }}</code></li>
                }
              </ul>
              <div class="circulation-review__actions">
                <button type="button" class="circulation-secondary" (click)="showReviewModal.set(false)">Back</button>
                <button type="button" class="circulation-reject" (click)="rejectBorrowDraft()">Clear Draft</button>
                <button type="button" class="circulation-primary" (click)="confirmBorrowDraft()">Approve Borrowing</button>
              </div>
            </div>
          </div>
        }
      </div>
    </app-shell>
  `,
})
export class StaffCirculationComponent implements OnInit {
  private readonly service = inject(StaffCirculationService);
  private readonly reportService = inject(StaffBookReportService);
  private readonly route = inject(ActivatedRoute);

  borrowerBarcode = '';
  bookBarcode = '';
  returnBarcode = '';
  dueDate = '';

  readonly mode = signal<'borrow' | 'return'>('borrow');
  readonly borrower = signal<BorrowerSummary | null>(null);
  readonly activeLoans = signal<CirculationLoan[]>([]);
  readonly requestedBooks = signal<CirculationRequestedBook[]>([]);
  readonly history = signal<CirculationLoan[]>([]);
  readonly summary = signal<CirculationSummary>({});
  readonly historyFilter = signal<'all' | 'returned'>('all');
  readonly queuedBarcodes = signal<string[]>([]);
  readonly selectedReturnKeys = signal<Set<string>>(new Set());
  readonly showReviewModal = signal(false);
  readonly bookReport = signal<BookReportData | null>(null);
  readonly feedback = signal('');
  readonly errorState = signal(false);
  readonly returnNotes: Record<string, string> = {};

  readonly activeLoanCount = computed(
    () => this.summary().active ?? this.borrower()?.active_loans ?? this.activeLoans().length,
  );

  readonly filteredHistory = computed(() =>
    this.historyFilter() === 'returned'
      ? this.history().filter((row) => this.isReturned(row))
      : this.history(),
  );

  ngOnInit(): void {
    const handoff = readCirculationHandoff(globalThis.sessionStorage);
    if (handoff) {
      this.borrowerBarcode = handoff.borrowerBarcode;
      this.queuedBarcodes.set([...handoff.copyBarcodes]);
      clearCirculationHandoff(globalThis.sessionStorage);
      void this.lookupBorrower();
    }
    const rawTitleId = Number(this.route.snapshot?.queryParamMap?.get('title_id') || 0);
    if (Number.isInteger(rawTitleId) && rawTitleId > 0) {
      void this.loadBookReport(rawTitleId);
    }
  }

  async loadBookReport(titleId: number): Promise<void> {
    try {
      const response = await this.reportService.load(titleId);
      const data = (response.data || {}) as { report?: BookReportData };
      this.bookReport.set(data.report || null);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Book report could not be loaded.');
    }
  }

  async lookupBorrower(): Promise<void> {
    const barcode = this.borrowerBarcode.trim();
    if (!barcode) {
      this.showError('Scan or enter a borrower ID barcode first.');
      return;
    }
    this.feedback.set('');
    try {
      const response = await this.service.lookupStudent(barcode);
      const data = (response.data || {}) as {
        borrower?: BorrowerSummary;
        active_loans?: CirculationLoan[];
        requested_books?: CirculationRequestedBook[];
        history?: CirculationLoan[];
        summary?: CirculationSummary;
      };
      this.borrower.set(data.borrower || null);
      this.activeLoans.set(Array.isArray(data.active_loans) ? data.active_loans : []);
      this.requestedBooks.set(Array.isArray(data.requested_books) ? data.requested_books : []);
      this.history.set(Array.isArray(data.history) ? data.history : []);
      this.summary.set(data.summary && typeof data.summary === 'object' ? data.summary : {});
      this.historyFilter.set('all');
      this.selectedReturnKeys.set(new Set());
      this.errorState.set(false);
      if (data.borrower) {
        this.feedback.set(`${data.borrower.name || data.borrower.full_name || 'Borrower'} is ready for circulation.`);
      }
    } catch (error) {
      this.borrower.set(null);
      this.activeLoans.set([]);
      this.requestedBooks.set([]);
      this.history.set([]);
      this.summary.set({});
      this.showError(error instanceof Error ? error.message : 'Borrower not found.');
    }
  }

  clearSession(): void {
    this.borrower.set(null);
    this.activeLoans.set([]);
    this.requestedBooks.set([]);
    this.history.set([]);
    this.summary.set({});
    this.queuedBarcodes.set([]);
    this.selectedReturnKeys.set(new Set());
    this.historyFilter.set('all');
    this.borrowerBarcode = '';
    this.errorState.set(false);
    this.feedback.set('Circulation session cleared.');
  }

  addBookBarcode(): void {
    const code = this.bookBarcode.trim();
    if (!code || this.queuedBarcodes().includes(code)) return;
    this.queuedBarcodes.update((list) => [...list, code]);
    this.bookBarcode = '';
  }

  removeBarcode(code: string): void {
    this.queuedBarcodes.update((list) => list.filter((b) => b !== code));
  }

  clearQueue(): void {
    this.queuedBarcodes.set([]);
  }

  rejectBorrowDraft(): void {
    this.queuedBarcodes.set([]);
    this.showReviewModal.set(false);
    this.errorState.set(false);
    this.feedback.set('Borrowing draft rejected and cleared.');
  }

  async confirmBorrowDraft(): Promise<void> {
    this.showReviewModal.set(false);
    await this.checkout();
  }

  selectReturnByBarcode(): void {
    const code = this.returnBarcode.trim();
    if (!code) return;
    if (!this.borrower()) {
      this.showError('Scan a borrower ID before selecting returns.');
      return;
    }
    const loan = this.activeLoans().find(
      (candidate) => String(candidate.copy_barcode || candidate.barcode || '').trim() === code,
    );
    if (!loan) {
      this.showError('That copy is not an active loan for this borrower.');
      return;
    }
    this.selectedReturnKeys.update((current) => {
      const next = new Set(current);
      next.add(this.returnLoanKey(loan));
      return next;
    });
    this.returnBarcode = '';
    this.errorState.set(false);
    this.feedback.set(`${this.selectedReturnKeys().size} return(s) selected.`);
  }

  toggleReturnLoan(loan: CirculationLoan, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const key = this.returnLoanKey(loan);
    this.selectedReturnKeys.update((current) => {
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async returnSelected(): Promise<void> {
    const b = this.borrower();
    if (!b) return;
    const selected = this.activeLoans().filter((loan) =>
      this.selectedReturnKeys().has(this.returnLoanKey(loan)),
    );
    if (!selected.length) {
      this.showError('Select or scan at least one active book to return.');
      return;
    }
    try {
      const response = await this.service.returnBooks({
        borrowerId: b.id,
        loanIds: selected.map((loan) => loan.id),
        copyBarcodes: selected
          .map((loan) => String(loan.copy_barcode || loan.barcode || '').trim())
          .filter(Boolean),
      });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return processed successfully.');
      this.selectedReturnKeys.set(new Set());
      await this.lookupBorrower();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Return failed.');
    }
  }

  async checkout(): Promise<void> {
    const targetBarcode = this.borrower()?.barcode || this.borrowerBarcode.trim();
    try {
      const response = await this.service.borrow({
        borrowerBarcode: targetBarcode,
        bookBarcodes: this.queuedBarcodes(),
        dueDate: this.dueDate,
      });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Checkout completed.');
      this.queuedBarcodes.set([]);
      await this.lookupBorrower();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Checkout failed.');
    }
  }

  async decideRequest(req: CirculationRequestedBook, action: 'approve' | 'reject'): Promise<void> {
    const key = this.requestKey(req);
    try {
      if (req.request_type === 'return') {
        const note = String(this.returnNotes[key] || '').trim();
        if (action === 'reject' && !note) {
          this.showError('Enter a reason before rejecting the return request.');
          return;
        }
        const response = await this.service.decideReturn(action, req.type || '', req.id, note);
        delete this.returnNotes[key];
        this.errorState.set(false);
        this.feedback.set(response.message || (action === 'approve' ? 'Return approved.' : 'Return rejected.'));
      } else {
        const response = await this.service.decideBorrowing(action, req.id);
        this.errorState.set(false);
        this.feedback.set(response.message || (action === 'approve' ? 'Borrow request approved.' : 'Borrow request rejected.'));
      }
      await this.lookupBorrower();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Request decision could not be saved.');
    }
  }

  async returnSingle(loan: CirculationLoan): Promise<void> {
    const b = this.borrower();
    if (!b) return;
    const copyCode = String(loan.copy_barcode || loan.barcode || '').trim();
    try {
      const response = await this.service.returnBooks({
        borrowerId: b.id,
        loanIds: [loan.id],
        copyBarcodes: copyCode ? [copyCode] : [],
      });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return processed.');
      await this.lookupBorrower();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Return failed.');
    }
  }

  requestKey(req: CirculationRequestedBook): string {
    return `${req.request_type || 'borrow'}:${req.type || ''}:${req.id}`;
  }

  returnLoanKey(loan: CirculationLoan): string {
    if (loan.loan_key) return loan.loan_key;
    return `${loan.storage || 'legacy'}:${loan.id}`;
  }

  isReturned(row: CirculationLoan): boolean {
    return Boolean(row.return_date) || String(row.status || '').toLowerCase() === 'returned';
  }

  statusClass(status?: string): string {
    const value = String(status || '').toLowerCase();
    if (value.includes('overdue')) return 'overdue';
    if (value.includes('borrow')) return 'borrowed';
    if (value.includes('return')) return 'returned';
    return 'neutral';
  }

  initialsOf(b: BorrowerSummary): string {
    const name = String(b.name || b.full_name || '').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const first = b.firstname?.[0] || parts[0]?.[0] || '';
    const last = b.lastname?.[0] || (parts.length > 1 ? parts[parts.length - 1][0] : '');
    return `${first}${last}`.toUpperCase() || '--';
  }

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value || '');
  }

  fmtDate(value?: string): string {
    return value ? formatDate(value) : '';
  }

  peso(value: number | string): string {
    return formatPeso(Number(value) || 0);
  }

  private showError(msg: string): void {
    this.errorState.set(true);
    this.feedback.set(msg);
  }
}
