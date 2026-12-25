import { Component, computed, input, signal } from '@angular/core';
import { NormalizedBook } from '../../../features/student/models/student.models';
import { spinePaletteForBook } from '../../utils/catalog-discovery';

@Component({
  selector: 'app-book-cover',
  template: `
    <div
      class="opac-cover"
      [class.opac-cover--sm]="size() === 'sm'"
      [class.opac-cover--md]="size() === 'md'"
      [class.opac-cover--lg]="size() === 'lg'"
      [style.background]="palette().bg"
      [attr.data-has-image]="hasImage()"
    >
      <span class="opac-cover__spine" [style.background]="palette().accent" aria-hidden="true"></span>
      @if (hasImage()) {
        <img
          [src]="book().coverUrl"
          [alt]="book().title"
          class="opac-cover__img"
          loading="lazy"
          (error)="imageFailed.set(true)"
        />
      } @else {
        <div class="opac-cover__fallback" aria-hidden="true">
          @if (size() !== 'sm' && book().category) {
            <span class="opac-cover__category">{{ book().category }}</span>
          }
          <span class="opac-cover__title">{{ size() === 'sm' ? initials() : shortTitle() }}</span>
          @if (size() === 'lg') {
            <span class="opac-cover__author">{{ book().author }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class BookCoverComponent {
  readonly book = input.required<NormalizedBook>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly imageFailed = signal(false);

  readonly palette = computed(() => spinePaletteForBook(this.book()));
  readonly hasImage = computed(() => Boolean(this.book().coverUrl) && !this.imageFailed());

  readonly initials = computed(() => {
    const words = this.book().title.split(/\s+/).filter(Boolean);
    return words.slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'BK';
  });

  readonly shortTitle = computed(() => {
    const title = this.book().title;
    return title.length > 48 ? `${title.slice(0, 45).trim()}…` : title;
  });
}
