import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BorrowerRole, RenewalService } from '../../../core/services/renewal.service';

export interface RenewableLoan {
  id?: number | string;
  loan_id?: number | string;
  title?: string;
  due_date?: string;
}

@Component({
  selector: 'app-renewal-modal',
  imports: [FormsModule],
  template: `
    @if (activeLoan(); as loan) {
      <div
        class="modal fade show d-block"
        style="background: rgba(16, 47, 82, 0.45); z-index: 1070"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'renewal-modal-title-' + loanId(loan)"
      >
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content renewal-modal" [class]="contentClass()">
            <form (ngSubmit)="submit()">
              <div class="modal-header text-white" [class]="headerClass()">
                <h5 class="modal-title" [id]="'renewal-modal-title-' + loanId(loan)">Renew book</h5>
                <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="close()"></button>
              </div>
              <div class="modal-body">
                <p class="renewal-modal__loan">
                  <strong>{{ loan.title || 'this book' }}</strong>
                  <span>Due {{ loan.due_date || '—' }}</span>
                </p>
                <label class="form-label fw-semibold" [for]="'renewal-reason-' + loanId(loan)">
                  Reason (optional)
                </label>
                <textarea
                  class="form-control"
                  [id]="'renewal-reason-' + loanId(loan)"
                  name="reason"
                  rows="4"
                  maxlength="500"
                  placeholder="Tell us why you need more time."
                  [(ngModel)]="reason"
                ></textarea>
                <div class="form-text">
                  Requests add one standard seven-day period and require librarian approval.
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-light" (click)="close()">Close</button>
                <button type="submit" class="btn renewal-modal__submit" [disabled]="submitting()">
                  Request +7 days
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }
  `,
})
export class RenewalModalComponent {
  private readonly service = inject(RenewalService);

  readonly role = input<BorrowerRole>('student');
  readonly contentClass = input<string>('');
  readonly headerClass = input<string>('');
  readonly changed = output<void>();
  readonly failed = output<string>();

  readonly activeLoan = signal<RenewableLoan | null>(null);
  readonly submitting = signal(false);
  reason = '';

  loanId(loan: RenewableLoan): string {
    return String(loan.id ?? loan.loan_id ?? '');
  }

  open(loan: RenewableLoan): void {
    if (!this.loanId(loan)) return;
    this.reason = '';
    this.submitting.set(false);
    this.activeLoan.set(loan);
  }

  close(): void {
    this.activeLoan.set(null);
    this.submitting.set(false);
  }

  async submit(): Promise<void> {
    const loan = this.activeLoan();
    if (!loan) return;
    this.submitting.set(true);
    try {
      await this.service.request(this.role(), Number(this.loanId(loan)), this.reason.trim());
      this.close();
      this.changed.emit();
    } catch (error) {
      this.submitting.set(false);
      this.failed.emit(error instanceof Error ? error.message : 'Unable to submit the renewal request.');
    }
  }
}
