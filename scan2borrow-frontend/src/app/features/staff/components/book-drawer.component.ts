import { Component, input, output } from '@angular/core';
import { BookTitleSummary } from '../../student/models/student.models';

@Component({
  selector: 'app-book-drawer',
  template: `
    @if (book(); as b) {
      <aside class="offcanvas offcanvas-end show d-block shadow" tabindex="-1" role="dialog" aria-modal="true">
        <div class="offcanvas-header border-bottom">
          <h5 class="offcanvas-title">{{ b.title }}</h5>
          <button type="button" class="btn-close" aria-label="Close" (click)="closed.emit()"></button>
        </div>
        <div class="offcanvas-body">
          <dl class="row mb-0">
            <dt class="col-4">Author</dt><dd class="col-8">{{ b.author || '—' }}</dd>
            <dt class="col-4">Category</dt><dd class="col-8">{{ b.category || '—' }}</dd>
            <dt class="col-4">ISBN</dt><dd class="col-8">{{ b.isbn || '—' }}</dd>
            <dt class="col-4">Copies</dt><dd class="col-8">{{ b.available_quantity ?? 0 }} / {{ b.quantity ?? 0 }}</dd>
          </dl>
          <div class="mt-3">
            <button type="button" class="btn btn-outline-primary btn-sm" (click)="viewCopies.emit(b.id)">View copies</button>
          </div>
        </div>
      </aside>
    }
  `,
})
export class BookDrawerComponent {
  readonly book = input<BookTitleSummary | null>(null);
  readonly closed = output<void>();
  readonly viewCopies = output<number>();
}
