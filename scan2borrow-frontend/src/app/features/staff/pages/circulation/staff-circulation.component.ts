import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StudentLoan } from '../../../student/models/student.models';
import { BorrowerSummary } from '../../models/staff.models';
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
        <div class="page-head">
          <div><h2>Circulation Desk</h2><p>Scan borrower IDs and physical copy barcodes to check out or process returns.</p></div>
        </div>

        @if (feedback()) {
          <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
            {{ feedback() }}
          </div>
        }

        <div class="row g-4">
          <div class="col-lg-5">
            <form class="soft-card mb-3" (ngSubmit)="lookupBorrower()">
              <h3 class="h6 mb-3">1. Lookup Borrower</h3>
              <div class="input-group">
                <input name="borrower_barcode" class="form-control" placeholder="Scan borrower ID barcode" required [(ngModel)]="borrowerBarcode" />
                <button type="submit" class="btn btn-primary">Lookup</button>
              </div>
            </form>

            @if (borrower(); as b) {
              <section class="soft-card">
                <div class="text-uppercase small text-muted fw-bold">Active Borrower</div>
                <h4 class="h5 mb-1">{{ b.full_name || b.name }}</h4>
                <div class="small text-muted">{{ b.barcode }} · {{ b.role || 'member' }}</div>
              </section>
            }
          </div>

          <div class="col-lg-7">
            <section class="soft-card mb-3">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h3 class="h6 mb-0">
                  2. Scan Copy Barcodes
                  <span class="badge bg-primary ms-2" data-queue-count="true">{{ queuedBarcodes().length }}</span>
                </h3>
                @if (queuedBarcodes().length > 0) {
                  <button type="button" class="btn btn-sm btn-outline-secondary" (click)="clearQueue()">Clear queue</button>
                }
              </div>
              <form class="d-flex gap-2 mb-3" (ngSubmit)="addBookBarcode()">
                <input name="book_barcode" class="form-control" placeholder="Scan physical copy barcode" [(ngModel)]="bookBarcode" />
                <button type="submit" class="btn btn-outline-primary">Add</button>
              </form>

              @if (queuedBarcodes().length === 0) {
                <app-empty-state
                  icon="circulation"
                  title="Queue is empty"
                  message="Scan one or more physical book copy barcodes to begin checkout."
                />
              } @else {
                <ul class="list-group mb-3">
                  @for (code of queuedBarcodes(); track code) {
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                      <code>{{ code }}</code>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="removeBarcode(code)">Remove</button>
                    </li>
                  }
                </ul>
              }

              <div class="row g-2 align-items-end mt-2">
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold" for="circ-due">Due Date (optional)</label>
                  <input id="circ-due" type="date" name="due_date" class="form-control" [(ngModel)]="dueDate" />
                </div>
                <div class="col-sm-6">
                  <button
                    type="button"
                    class="btn btn-accent w-100"
                    [disabled]="!borrower() || queuedBarcodes().length === 0"
                    (click)="checkout()"
                  >
                    Complete Checkout
                  </button>
                </div>
              </div>
            </section>

            @if (activeLoans().length > 0) {
              <section class="table-card">
                <h3 class="h6 mb-3">Active Loans</h3>
                <ul class="list-group list-group-flush">
                  @for (loan of activeLoans(); track loan.id) {
                    <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                      <span><strong>{{ loan.title }}</strong> <small class="text-muted">({{ loan.due_date || '—' }})</small></span>
                      <button type="button" class="btn btn-sm btn-outline-success" (click)="returnSingle(loan.id)">Return</button>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
        </div>
      </div>
    </app-shell>
  `,
})
export class StaffCirculationComponent implements OnInit {
  private readonly service = inject(StaffCirculationService);

  borrowerBarcode = '';
  bookBarcode = '';
  dueDate = '';

  readonly borrower = signal<BorrowerSummary | null>(null);
  readonly activeLoans = signal<StudentLoan[]>([]);
  readonly queuedBarcodes = signal<string[]>([]);
  readonly feedback = signal('');
  readonly errorState = signal(false);

  ngOnInit(): void {
    const handoff = readCirculationHandoff(globalThis.sessionStorage);
    if (handoff) {
      this.borrowerBarcode = handoff.borrowerBarcode;
      this.queuedBarcodes.set([...handoff.copyBarcodes]);
      clearCirculationHandoff(globalThis.sessionStorage);
      void this.lookupBorrower();
    }
  }

  async lookupBorrower(): Promise<void> {
    this.feedback.set('');
    try {
      const response = await this.service.lookupStudent(this.borrowerBarcode.trim());
      const data = (response.data || {}) as { borrower?: BorrowerSummary; active_loans?: StudentLoan[] };
      this.borrower.set(data.borrower || null);
      this.activeLoans.set(Array.isArray(data.active_loans) ? data.active_loans : []);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Borrower not found.');
    }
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

  async checkout(): Promise<void> {
    try {
      const response = await this.service.borrow({
        borrowerBarcode: this.borrowerBarcode.trim(),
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

  async returnSingle(loanId: number): Promise<void> {
    const b = this.borrower();
    if (!b) return;
    try {
      const response = await this.service.returnBooks({ borrowerId: b.id, loanIds: [loanId] });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return processed.');
      await this.lookupBorrower();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Return failed.');
    }
  }

  private showError(msg: string): void {
    this.errorState.set(true);
    this.feedback.set(msg);
  }
}
