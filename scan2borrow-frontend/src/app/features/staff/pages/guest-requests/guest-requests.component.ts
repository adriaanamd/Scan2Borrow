import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { resolveMediaUrl } from '../../../../core/utils/media';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { GuestRequestRow } from '../../models/staff.models';
import { StaffGuestRequestService } from '../../services/staff-admin.services';

@Component({
  selector: 'app-guest-requests-page',
  imports: [FormsModule, AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Guest Requests">
      <div class="guest-requests-page">
        <div class="page-head">
          <div>
            <p class="guest-requests__eyebrow">Circulation review</p>
            <h2>Guest requests</h2>
            <p class="guest-requests__description">
              Review the verification photo and book details before releasing a guest borrow request.
            </p>
          </div>
        </div>

        @if (feedback()) {
          <div
            class="alert guest-requests__feedback"
            [class.alert-success]="!feedbackIsError()"
            [class.alert-danger]="feedbackIsError()"
            role="status"
          >
            {{ feedback() }}
          </div>
        }

        <section class="table-card guest-requests__section">
          <div class="guest-requests__section-heading">
            <div>
              <div class="section-title">Pending guest requests</div>
              <div class="guest-requests__section-description">Requests waiting for photo and identity verification.</div>
            </div>
            <span class="guest-requests__count" aria-label="Pending request count">{{ requests().length }}</span>
          </div>

          @if (requests().length === 0) {
            <div class="p-4">
              <app-empty-state
                icon="request"
                title="No pending guest borrow requests"
                message="New visitor borrow requests will appear here."
              />
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover guest-requests__table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Book</th>
                    <th>Accession</th>
                    <th>Requested</th>
                    <th>Status</th>
                    <th>Verification</th>
                    <th class="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (req of requests(); track req.id) {
                    <tr>
                      <td>
                        <div class="d-flex align-items-center gap-2">
                          @if (mediaUrl(req.visitor_photo)) {
                            <img
                              [src]="mediaUrl(req.visitor_photo)"
                              alt="Guest photo"
                              class="rounded-circle flex-shrink-0"
                              style="width: 38px; height: 38px; object-fit: cover;"
                            />
                          }
                          <div>
                            <strong>{{ displayName(req) }}</strong>
                            <div class="text-muted small">{{ req.visitor_number || '—' }} &middot; {{ req.id_barcode || '—' }}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{{ req.title || '—' }}</strong>
                        <div class="text-muted small">{{ req.author || '—' }}</div>
                      </td>
                      <td><code>{{ req.accession || req.accession_no || req.barcode || '—' }}</code></td>
                      <td class="small">{{ req.requested_at || req.created_at || '—' }}</td>
                      <td><app-status-badge [status]="req.request_status || req.status || 'Pending'" /></td>
                      <td>
                        @if (mediaUrl(req.verification_photo)) {
                          <button type="button" class="btn btn-outline-primary btn-sm" (click)="openPhoto(req)">View</button>
                        } @else {
                          <span class="text-muted">—</span>
                        }
                      </td>
                      <td class="text-end text-nowrap">
                        <button type="button" class="btn btn-success btn-sm" (click)="openReview(req)">Review</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        @if (photoViewer(); as pv) {
          <div
            class="modal fade show d-block"
            style="background: rgba(15, 23, 42, 0.5);"
            id="viewPhotoModal"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
          >
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header">
                  <h5 class="modal-title">Verification Photo</h5>
                  <button type="button" class="btn-close" aria-label="Close" (click)="photoViewer.set(null)"></button>
                </div>
                <div class="modal-body text-center">
                  <img
                    id="photoViewer"
                    [src]="pv.src"
                    alt="Verification photo"
                    class="img-fluid rounded border"
                    style="max-height: 60vh; width: auto;"
                  />
                  <div class="small text-muted mt-2" id="photoCaption">{{ pv.caption }}</div>
                </div>
              </div>
            </div>
          </div>
        }

        @if (selected(); as req) {
          <div
            class="modal fade show d-block"
            style="background: rgba(15, 23, 42, 0.5);"
            id="reviewModal"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
          >
            <div class="modal-dialog modal-xl modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header text-white" style="background: var(--primary)">
                  <h5 class="modal-title">Review guest borrow request</h5>
                  <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="closeReview()"></button>
                </div>
                <div class="modal-body">
                  <div class="row g-4">
                    <div class="col-md-5 text-center">
                      <div class="small text-muted text-uppercase fw-bold mb-2">Live Verification Photo</div>
                      @if (mediaUrl(req.verification_photo)) {
                        <img
                          id="review-verif"
                          [src]="mediaUrl(req.verification_photo)"
                          alt="Verification photo"
                          class="img-fluid rounded border"
                          style="max-height: 340px;"
                        />
                      } @else {
                        <div class="border rounded p-4 text-muted">No verification photo supplied.</div>
                      }
                      <div class="small text-muted mt-2">
                        The guest must be holding the requested book while facing the camera.
                      </div>
                    </div>
                    <div class="col-md-7">
                      <div class="d-flex align-items-center gap-3 mb-3">
                        @if (mediaUrl(req.visitor_photo)) {
                          <img
                            id="review-photo"
                            [src]="mediaUrl(req.visitor_photo)"
                            alt="Borrower photo"
                            class="rounded-circle"
                            style="width: 76px; height: 76px; object-fit: cover;"
                          />
                        }
                        <div>
                          <h4 class="mb-0" id="review-name">{{ displayName(req) }}</h4>
                          <div class="text-muted small" id="review-visno">{{ req.visitor_number || '' }}</div>
                          <div class="text-muted small" id="review-idbarcode">{{ req.id_barcode || '' }}</div>
                        </div>
                      </div>
                      <table class="table table-sm mb-3">
                        <tr><th>Book Title</th><td id="review-title">{{ req.title || '—' }}</td></tr>
                        <tr><th>Author</th><td id="review-author">{{ req.author || '—' }}</td></tr>
                        <tr><th>Accession No.</th><td id="review-accession">{{ req.accession || req.accession_no || req.barcode || '—' }}</td></tr>
                      </table>
                      <label class="form-label fw-semibold" for="review-notes">
                        Notes / Reason <span class="text-muted small">(required when rejecting)</span>
                      </label>
                      <textarea
                        id="review-notes"
                        class="form-control mb-3"
                        rows="2"
                        placeholder="Optional approval note, or rejection reason..."
                        [(ngModel)]="reviewNotes"
                      ></textarea>
                      <div class="d-flex gap-2">
                        <button type="button" class="btn btn-danger flex-fill" (click)="review(req.id, 'reject', reviewNotes)">
                          Reject
                        </button>
                        <button type="button" class="btn btn-success flex-fill" (click)="review(req.id, 'approve', reviewNotes)">
                          Approve and release
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </app-shell>
  `,
})
export class GuestRequestsComponent implements OnInit {
  private readonly service = inject(StaffGuestRequestService);
  readonly requests = signal<GuestRequestRow[]>([]);
  readonly selected = signal<GuestRequestRow | null>(null);
  readonly photoViewer = signal<{ src: string; caption: string } | null>(null);
  readonly feedback = signal('');
  readonly feedbackIsError = signal(false);
  reviewNotes = '';

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { requests?: GuestRequestRow[] };
      this.requests.set(Array.isArray(data.requests) ? data.requests : []);
    } catch (error) {
      this.requests.set([]);
      this.setFeedback(error instanceof Error ? error.message : 'Unable to load guest requests.', true);
    }
  }

  displayName(req: GuestRequestRow): string {
    return (
      req.name ||
      req.visitor_name ||
      `${req.firstname || ''} ${req.lastname || ''}`.trim() ||
      'Guest'
    );
  }

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value || '');
  }

  openPhoto(req: GuestRequestRow): void {
    this.photoViewer.set({
      src: this.mediaUrl(req.verification_photo),
      caption: `${this.displayName(req)} holding "${req.title || ''}"`,
    });
  }

  openReview(req: GuestRequestRow): void {
    this.reviewNotes = '';
    this.selected.set(req);
  }

  closeReview(): void {
    this.selected.set(null);
    this.reviewNotes = '';
  }

  async review(id: number, action: string, notes = ''): Promise<void> {
    const trimmedNotes = String(notes || '').trim();
    if (action === 'reject' && !trimmedNotes) {
      this.setFeedback('Enter a reason before rejecting the guest request.', true);
      return;
    }
    try {
      const response = await this.service.review(id, action, trimmedNotes);
      this.closeReview();
      this.setFeedback(response.message || `Request ${action}d.`, false);
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not save guest request decision.', true);
    }
  }

  private setFeedback(message: string, isError: boolean): void {
    this.feedback.set(message);
    this.feedbackIsError.set(isError);
  }
}
