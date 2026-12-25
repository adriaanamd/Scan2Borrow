import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { BulkBorrowCart, CartLine } from '../../../../core/models/bulk-borrow-cart';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { ToastService } from '../../../../core/services/toast.service';
import { BookCoverComponent } from '../../../../shared/components/book-cover/book-cover.component';
import { BookDetailDrawerComponent } from '../../../../shared/components/book-detail-drawer/book-detail-drawer.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import {
  activeWaitlistIds,
  buildFacets,
  CATALOG_SORT_OPTIONS,
  clearRecentSearches,
  explainRecommendation,
  filterBooksClientSide,
  findSimilarBooks,
  loadRecentSearches,
  loadViewMode,
  normalizeBook,
  removeRecentSearch,
  saveRecentSearch,
  saveViewMode,
  sortBooks,
  sortParamsForApi,
} from '../../../../shared/utils/catalog-discovery';
import {
  ActiveHoldSummary,
  BarcodeCopyLookup,
  BookTitleSummary,
  CatalogSortKey,
  CatalogViewMode,
  NormalizedBook,
} from '../../models/student.models';
import { StudentSearchService } from '../../services/student.services';

interface ActiveFilterChip {
  key: 'search' | 'category' | 'status' | 'floor';
  label: string;
}

@Component({
  selector: 'app-student-search-page',
  imports: [
    FormsModule,
    RouterLink,
    AppShellComponent,
    BookCoverComponent,
    BookDetailDrawerComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    UiIconComponent,
  ],
  template: `
    <div [class]="isTeacher() ? 'teacher-search-page' : 'student-search-page'" class="opac-page">
      <app-shell [title]="isTeacher() ? 'Borrow Books' : 'Search Books'" [role]="role()">
        <div [class]="isTeacher() ? 'teacher-library-page' : 'student-library-page'" class="opac-shell">
          <!-- Hero Discovery Header + Unified Search Bar -->
          <header class="opac-hero">
            <div class="opac-hero__top">
              <div>
                <div class="opac-eyebrow">{{ isTeacher() ? 'Faculty library' : 'Student library' }}</div>
                <h2 class="opac-hero__title">{{ isTeacher() ? 'Borrow Books' : 'Book Catalog' }}</h2>
                <p class="opac-hero__subtitle mb-0">
                  {{
                    isTeacher()
                      ? 'Search the collection, compare copies by shelf location, and build a class borrow cart.'
                      : 'Search by title, author, subject, or ISBN — inspect shelf locations and borrow or join a hold queue.'
                  }}
                </p>
              </div>
              <div class="opac-hero__stats" aria-label="Catalog summary">
                <div class="opac-hero-stat">
                  <span class="opac-hero-stat__value tabular-nums">{{ totalMatches() }}</span>
                  <span class="opac-hero-stat__label">{{ totalMatches() === 1 ? 'Title' : 'Titles' }}</span>
                </div>
                <div class="opac-hero-stat">
                  <span class="opac-hero-stat__value tabular-nums">{{ waitlistIds().size }}</span>
                  <span class="opac-hero-stat__label">On hold</span>
                </div>
                @if (isTeacher()) {
                  <button
                    type="button"
                    class="opac-hero-stat opac-hero-stat--action"
                    [class.has-items]="cartCount() > 0"
                    (click)="cartOpen.set(true)"
                    aria-label="Open borrow cart"
                  >
                    <span class="opac-hero-stat__value tabular-nums">{{ cartCount() }}</span>
                    <span class="opac-hero-stat__label">In cart</span>
                  </button>
                }
              </div>
            </div>

            <form id="searchForm" class="opac-search-bar" (ngSubmit)="submitSearch()" role="search" aria-label="Search library catalog">
              <div class="opac-search-bar__input-wrap">
                <app-ui-icon name="search" size="sm" class="opac-search-bar__icon" />
                <input
                  #searchInput
                  type="search"
                  name="search"
                  id="search"
                  class="opac-search-bar__input"
                  placeholder="Search title, author, subject, publisher, or ISBN…"
                  autocomplete="off"
                  [(ngModel)]="query"
                />
                @if (query) {
                  <button
                    type="button"
                    class="opac-search-bar__clear"
                    aria-label="Clear search query"
                    (click)="clearQueryOnly()"
                  >
                    <app-ui-icon name="close" size="sm" />
                  </button>
                }
                <kbd class="opac-kbd d-none d-md-inline-flex" aria-hidden="true">/</kbd>
              </div>
              <button type="submit" class="btn btn-accent opac-search-bar__submit">
                Search
              </button>
              <button
                type="button"
                class="btn opac-search-bar__barcode-btn"
                [class.is-active]="barcodeOpen()"
                [attr.aria-expanded]="barcodeOpen()"
                (click)="toggleBarcodeLookup()"
              >
                <app-ui-icon name="barcode" size="sm" />
                <span class="d-none d-sm-inline">Lookup Barcode</span>
              </button>
            </form>

            @if (recentSearches().length > 0) {
              <div class="opac-recent" aria-label="Recent searches">
                <span class="opac-recent__label">Recent:</span>
                @for (term of recentSearches(); track term) {
                  <span class="opac-recent-chip">
                    <button type="button" class="opac-recent-chip__term" (click)="applyRecentSearch(term)">
                      {{ term }}
                    </button>
                    <button
                      type="button"
                      class="opac-recent-chip__remove"
                      [attr.aria-label]="'Remove recent search ' + term"
                      (click)="deleteRecentSearch(term)"
                    >
                      &times;
                    </button>
                  </span>
                }
                <button type="button" class="opac-recent__clear" (click)="wipeRecentSearches()">Clear all</button>
              </div>
            }

            @if (barcodeOpen()) {
              <div class="opac-barcode-panel" role="region" aria-label="Barcode quick lookup">
                <form class="opac-barcode-panel__form" (ngSubmit)="lookupByBarcode()">
                  <label class="visually-hidden" for="opac-barcode-input">Book copy barcode</label>
                  <input
                    id="opac-barcode-input"
                    type="text"
                    name="barcode"
                    class="form-control form-control-sm"
                    placeholder="Scan or type a copy barcode (e.g., BK-00102)…"
                    [(ngModel)]="barcodeQuery"
                  />
                  <button type="submit" class="btn btn-sm btn-primary" [disabled]="barcodeLoading()">
                    {{ barcodeLoading() ? 'Checking…' : 'Check copy' }}
                  </button>
                </form>
                @if (barcodeError()) {
                  <div class="small text-danger mt-2" role="alert">{{ barcodeError() }}</div>
                }
                @if (barcodeResult(); as copy) {
                  <div class="opac-barcode-result mt-2">
                    <div>
                      <strong>{{ copy.title }}</strong>
                      <div class="small text-muted">
                        {{ copy.author || 'Unknown author' }} &middot; Barcode <code>{{ copy.barcode }}</code>
                      </div>
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                      <app-status-badge [status]="copy.status" />
                      @if (copy.status === 'Available') {
                        @if (isTeacher()) {
                          <button type="button" class="btn btn-sm btn-accent" (click)="addBarcodeCopyToCart(copy)">
                            Add copy to cart
                          </button>
                        } @else {
                          <button type="button" class="btn btn-sm btn-primary" (click)="borrowBarcodeCopy(copy)">
                            Borrow this copy
                          </button>
                        }
                      } @else {
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-primary"
                          [disabled]="waitlistIds().has(copy.title_id)"
                          (click)="joinHold(copy.title_id, copy.title)"
                        >
                          {{ waitlistIds().has(copy.title_id) ? 'On waitlist' : 'Join Hold' }}
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </header>

          @if (feedback()) {
            <div
              class="alert opac-feedback"
              [class.alert-success]="!errorState()"
              [class.alert-danger]="errorState()"
              role="status"
            >
              <span>{{ feedback() }}</span>
              <div class="d-flex align-items-center gap-2">
                @if (lastReceiptCode()) {
                  <a
                    [routerLink]="['/receipt']"
                    [queryParams]="{ code: lastReceiptCode() }"
                    class="btn btn-sm btn-outline-success"
                  >
                    View receipt
                  </a>
                }
                <button type="button" class="btn-close btn-sm" aria-label="Dismiss message" (click)="feedback.set('')"></button>
              </div>
            </div>
          }

          <!-- Recommendations / Discovery Shelf -->
          <section id="recommendation-panel" class="opac-rec-panel" [class.is-collapsed]="!recommendationsExpanded()">
            <div class="opac-rec-panel__header">
              <div>
                <div class="opac-rec-panel__kicker">
                  <app-ui-icon name="sparkles" size="sm" />
                  <span>{{ personalizedRecs() ? 'Recommended for you' : 'Fresh on the shelves' }}</span>
                </div>
                <p class="opac-rec-panel__sub mb-0" id="recommendation-supporting-copy">
                  {{ recommendationCopy() }}
                </p>
              </div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none opac-rec-info-btn"
                  [attr.aria-expanded]="recsExplainerOpen()"
                  (click)="recsExplainerOpen.set(!recsExplainerOpen())"
                >
                  <app-ui-icon name="info" size="sm" />
                  <span>Why these books?</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  [attr.aria-expanded]="recommendationsExpanded()"
                  (click)="recommendationsExpanded.set(!recommendationsExpanded())"
                >
                  {{ recommendationsExpanded() ? 'Hide' : 'Show' }}
                </button>
              </div>
            </div>

            @if (recsExplainerOpen()) {
              <div class="opac-rec-explainer">
                <strong>How Scan2Borrow ranks suggestions:</strong>
                Uses a recency-weighted profile of your last 20 deliberate searches, prioritizing exact
                <em>subject keyword</em> matches, followed by <em>category</em>, <em>title</em>, <em>author</em>,
                and <em>description</em>. Only available copies you haven't already borrowed are shown; when you
                haven't searched yet, newest arrivals fill the shelf.
              </div>
            }

            @if (recommendationsExpanded()) {
              @if (recommendationsLoading()) {
                <div class="opac-rec-grid" aria-busy="true">
                  @for (placeholder of [1, 2, 3, 4]; track placeholder) {
                    <div class="opac-rec-card opac-skeleton-card"></div>
                  }
                </div>
              } @else if (recommendations().length === 0) {
                <p class="text-muted small mb-0">
                  No recommendations available yet. Try searching a topic above to personalize this shelf.
                </p>
              } @else {
                <div id="book-recommendations" class="opac-rec-grid">
                  @for (rec of recommendations(); track rec.id) {
                    <article class="opac-rec-card">
                      <button type="button" class="opac-rec-card__media" (click)="openDetail(rec, recReason(rec))">
                        <app-book-cover [book]="rec" size="md" />
                      </button>
                      <div class="opac-rec-card__body">
                        <span class="opac-reason-pill opac-reason-pill--compact">
                          {{ recReason(rec) }}
                        </span>
                        <h3 class="opac-rec-card__title">
                          <button type="button" class="opac-title-btn" (click)="openDetail(rec, recReason(rec))">
                            {{ rec.title }}
                          </button>
                        </h3>
                        <div class="opac-rec-card__author">{{ rec.author }}</div>
                        <div class="opac-rec-card__meta">
                          @if (rec.category) {
                            <span>{{ rec.category }}</span>
                          }
                          <span class="text-success fw-semibold tabular-nums">{{ rec.availableQuantity }} available</span>
                        </div>
                        <div class="opac-rec-card__actions">
                          @if (rec.availableQuantity > 0) {
                            @if (isTeacher()) {
                              <button type="button" class="btn btn-sm btn-accent flex-grow-1" (click)="addToCart(rec, 1)">
                                + Cart
                              </button>
                            } @else {
                              <button
                                type="button"
                                class="btn btn-sm btn-primary flex-grow-1"
                                [disabled]="busyBookId() === rec.id"
                                (click)="borrow(rec)"
                              >
                                Borrow
                              </button>
                            }
                          } @else {
                            <button
                              type="button"
                              class="btn btn-sm btn-outline-primary flex-grow-1"
                              [disabled]="waitlistIds().has(rec.id)"
                              (click)="joinHold(rec.id, rec.title)"
                            >
                              {{ waitlistIds().has(rec.id) ? 'On waitlist' : 'Join Hold' }}
                            </button>
                          }
                          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="openDetail(rec, recReason(rec))">
                            Details
                          </button>
                        </div>
                      </div>
                    </article>
                  }
                </div>
              }
            }
          </section>

          <!-- Main Discovery Workspace: Facet Rail + Results -->
          <div class="opac-workspace">
            <!-- Mobile Filter Backdrop -->
            @if (mobileFiltersOpen()) {
              <div class="opac-facet-backdrop d-lg-none" (click)="mobileFiltersOpen.set(false)" aria-hidden="true"></div>
            }

            <!-- Faceted Filter Sidebar -->
            <aside
              class="opac-facets"
              [class.is-open]="mobileFiltersOpen()"
              aria-label="Filter catalog results"
            >
              <div class="opac-facets__header">
                <div class="d-flex align-items-center gap-2">
                  <app-ui-icon name="sliders" size="sm" />
                  <strong>Refine results</strong>
                </div>
                @if (hasActiveFilters()) {
                  <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" (click)="showAllBooks()">
                    Reset
                  </button>
                }
                <button
                  type="button"
                  class="opac-icon-btn d-lg-none"
                  aria-label="Close filters"
                  (click)="mobileFiltersOpen.set(false)"
                >
                  <app-ui-icon name="close" size="sm" />
                </button>
              </div>

              <!-- Availability Facet -->
              <fieldset class="opac-facet-group">
                <legend class="opac-facet-group__title">Availability</legend>
                <button
                  type="button"
                  class="opac-facet-option"
                  [class.is-active]="!status"
                  (click)="setStatus('')"
                >
                  <span>All statuses</span>
                  <span class="opac-facet-count tabular-nums">{{ loadedBooks().length }}</span>
                </button>
                @for (opt of facets().statuses; track opt.value) {
                  <button
                    type="button"
                    class="opac-facet-option"
                    [class.is-active]="status === opt.value"
                    (click)="setStatus(status === opt.value ? '' : opt.value)"
                  >
                    <span>{{ opt.label }}</span>
                    <span class="opac-facet-count tabular-nums">{{ opt.count }}</span>
                  </button>
                }
              </fieldset>

              <!-- Category Facet -->
              <fieldset class="opac-facet-group">
                <legend class="opac-facet-group__title">Category / Subject</legend>
                @if (facets().categories.length > 6) {
                  <input
                    type="search"
                    class="form-control form-control-sm mb-2"
                    placeholder="Filter categories…"
                    aria-label="Filter category list"
                    [(ngModel)]="categoryFacetSearch"
                  />
                }
                <button
                  type="button"
                  class="opac-facet-option"
                  [class.is-active]="!category"
                  (click)="setCategory('')"
                >
                  <span>All categories</span>
                </button>
                @for (cat of visibleCategoryFacets(); track cat.value) {
                  <button
                    type="button"
                    class="opac-facet-option"
                    [class.is-active]="category === cat.value"
                    (click)="setCategory(category === cat.value ? '' : cat.value)"
                  >
                    <span class="text-truncate">{{ cat.label }}</span>
                    @if (cat.count > 0) {
                      <span class="opac-facet-count tabular-nums">{{ cat.count }}</span>
                    }
                  </button>
                } @empty {
                  <p class="small text-muted mb-0">No categories match.</p>
                }
              </fieldset>

              <!-- Floor Facet -->
              @if (facets().floors.length > 0) {
                <fieldset class="opac-facet-group">
                  <legend class="opac-facet-group__title">Floor</legend>
                  <button
                    type="button"
                    class="opac-facet-option"
                    [class.is-active]="!floor"
                    (click)="setFloor('')"
                  >
                    <span>All floors</span>
                  </button>
                  @for (f of facets().floors; track f.value) {
                    <button
                      type="button"
                      class="opac-facet-option"
                      [class.is-active]="floor === f.value"
                      (click)="setFloor(floor === f.value ? '' : f.value)"
                    >
                      <span>{{ f.label }}</span>
                      @if (f.count > 0) {
                        <span class="opac-facet-count tabular-nums">{{ f.count }}</span>
                      }
                    </button>
                  }
                </fieldset>
              }

              <!-- Accessible native select sync for assistive tools & quick jump -->
              <div class="opac-facet-selects visually-hidden">
                <label for="filter-category">Category</label>
                <select id="filter-category" name="category_name" [(ngModel)]="category" (change)="onFilterSelectChange()">
                  <option value="">All Categories</option>
                  @for (cat of categories(); track cat) {
                    <option [value]="cat">{{ cat }}</option>
                  }
                </select>
                <label for="filter-status">Availability</label>
                <select id="filter-status" name="status" [(ngModel)]="status" (change)="onFilterSelectChange()">
                  <option value="">All Status</option>
                  <option value="Available">Available</option>
                  <option value="Borrowed">Borrowed</option>
                  <option value="Reserved">Reserved</option>
                </select>
                <label for="filter-floor">Floor</label>
                <select id="filter-floor" name="floor" [(ngModel)]="floor" (change)="onFilterSelectChange()">
                  <option value="">All Floors</option>
                  @for (f of floors(); track f) {
                    <option [value]="f">{{ f }}</option>
                  }
                </select>
              </div>
            </aside>

            <!-- Results Column -->
            <section class="opac-results" id="all-books-panel" aria-label="Search results">
              <div class="opac-toolbar">
                <div class="opac-toolbar__left">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary d-lg-none d-inline-flex align-items-center gap-1"
                    (click)="mobileFiltersOpen.set(true)"
                  >
                    <app-ui-icon name="filter" size="sm" />
                    <span>Filters</span>
                    @if (activeFilterChips().length > 0) {
                      <span class="badge bg-primary rounded-pill">{{ activeFilterChips().length }}</span>
                    }
                  </button>
                  <span class="opac-result-count" data-result-count="true" aria-live="polite">
                    Showing <strong class="tabular-nums">{{ displayedBooks().length }}</strong>
                    @if (serverTotal() > displayedBooks().length && !hasClientOnlyFilter()) {
                      of <strong class="tabular-nums">{{ serverTotal() }}</strong>
                    }
                    {{ (hasClientOnlyFilter() ? displayedBooks().length : serverTotal()) === 1 ? 'title' : 'titles' }}
                  </span>
                </div>

                <div class="opac-toolbar__right">
                  <label class="visually-hidden" for="opac-sort">Sort results</label>
                  <select
                    id="opac-sort"
                    class="form-select form-select-sm opac-sort-select"
                    [ngModel]="sortKey()"
                    (ngModelChange)="setSort($event)"
                  >
                    @for (opt of sortOptions; track opt.value) {
                      <option [value]="opt.value">{{ opt.label }}</option>
                    }
                  </select>

                  <div class="opac-view-toggle" role="group" aria-label="Result view layout">
                    <button
                      type="button"
                      class="opac-view-toggle__btn"
                      [class.is-active]="viewMode() === 'grid'"
                      [attr.aria-pressed]="viewMode() === 'grid'"
                      title="Card view"
                      (click)="setViewMode('grid')"
                    >
                      <app-ui-icon name="grid" size="sm" />
                    </button>
                    <button
                      type="button"
                      class="opac-view-toggle__btn"
                      [class.is-active]="viewMode() === 'list'"
                      [attr.aria-pressed]="viewMode() === 'list'"
                      title="List view"
                      (click)="setViewMode('list')"
                    >
                      <app-ui-icon name="list" size="sm" />
                    </button>
                  </div>
                </div>
              </div>

              <!-- Active Filter Chips Bar -->
              <div class="opac-active-filters" [class.is-empty]="activeFilterChips().length === 0">
                @for (chip of activeFilterChips(); track chip.key) {
                  <button type="button" class="opac-filter-chip" (click)="removeFilter(chip.key)">
                    <span>{{ chip.label }}</span>
                    <span aria-hidden="true">&times;</span>
                  </button>
                }
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none p-0 ms-auto"
                  data-clear-filters="true"
                  (click)="showAllBooks()"
                >
                  Clear filters
                </button>
              </div>

              @if (loading()) {
                <div class="opac-results-grid" aria-busy="true">
                  @for (skeleton of [1, 2, 3, 4, 5, 6]; track skeleton) {
                    <div class="opac-book-card opac-skeleton-card"></div>
                  }
                </div>
              } @else if (displayedBooks().length === 0) {
                <div class="opac-empty-wrap">
                  <app-empty-state
                    icon="search"
                    title="No matching books found"
                    message="Try removing a filter, checking spelling, or browsing available categories."
                  />
                  @if (hasActiveFilters()) {
                    <div class="opac-recovery-actions">
                      @if (category) {
                        <button type="button" class="btn btn-sm btn-outline-primary" (click)="setCategory('')">
                          Drop category: {{ category }}
                        </button>
                      }
                      @if (floor) {
                        <button type="button" class="btn btn-sm btn-outline-primary" (click)="setFloor('')">
                          Show all floors
                        </button>
                      }
                      @if (status === 'Available') {
                        <button type="button" class="btn btn-sm btn-outline-primary" (click)="setStatus('')">
                          Include borrowed &amp; hold items
                        </button>
                      }
                      <button type="button" class="btn btn-sm btn-primary" (click)="showAllBooks()">
                        Show entire catalog
                      </button>
                    </div>
                  }
                </div>
              } @else if (viewMode() === 'grid') {
                <!-- Card / Discovery Grid View -->
                <div class="opac-results-grid">
                  @for (book of displayedBooks(); track book.id) {
                    <article class="opac-book-card">
                      <button
                        type="button"
                        class="opac-book-card__cover-btn"
                        (click)="openDetail(book)"
                        [attr.aria-label]="'View details for ' + book.title"
                      >
                        <app-book-cover [book]="book" size="md" />
                      </button>
                      <div class="opac-book-card__content">
                        <div class="opac-book-card__topline">
                          @if (book.category) {
                            <button type="button" class="opac-chip opac-chip--tiny" (click)="setCategory(book.category)">
                              {{ book.category }}
                            </button>
                          }
                          <app-status-badge [status]="book.availableQuantity > 0 ? 'Available' : book.status" />
                        </div>

                        <h3 class="opac-book-card__title">
                          <button type="button" class="opac-title-btn" (click)="openDetail(book)">
                            {{ book.title }}
                          </button>
                        </h3>
                        <button
                          type="button"
                          class="opac-book-card__author"
                          [disabled]="book.author === 'Unknown author'"
                          (click)="filterByAuthor(book.author)"
                        >
                          {{ book.author }}
                        </button>

                        @if (book.description) {
                          <p class="opac-book-card__excerpt">{{ book.description }}</p>
                        }

                        <div class="opac-book-card__meta">
                          @if (book.locationLabel) {
                            <span class="opac-meta-item">
                              <app-ui-icon name="location" size="sm" />
                              <span>{{ book.locationLabel }}</span>
                            </span>
                          }
                          <span class="opac-meta-item tabular-nums">
                            <strong>{{ book.availableQuantity }}</strong> / {{ book.quantity }} copies available
                          </span>
                        </div>

                        <div class="opac-book-card__actions">
                          @if (book.alreadyBorrowed) {
                            <span class="inst-badge inst-badge--primary flex-grow-1 justify-content-center">You have this</span>
                          } @else if (book.availableQuantity > 0 && isTeacher()) {
                            <button type="button" class="btn btn-sm btn-accent flex-grow-1" (click)="addToCart(book, 1)">
                              Add to Cart
                            </button>
                          } @else if (book.availableQuantity > 0) {
                            <button
                              type="button"
                              class="btn btn-sm btn-primary flex-grow-1"
                              [disabled]="busyBookId() === book.id"
                              (click)="borrow(book)"
                            >
                              {{ busyBookId() === book.id ? 'Requesting…' : 'Borrow' }}
                            </button>
                          } @else if (waitlistIds().has(book.id)) {
                            <button type="button" class="btn btn-sm btn-outline-secondary flex-grow-1" disabled>
                              On waitlist
                            </button>
                          } @else {
                            <button
                              type="button"
                              class="btn btn-sm btn-outline-primary flex-grow-1"
                              [disabled]="busyBookId() === book.id"
                              (click)="joinHold(book.id, book.title)"
                            >
                              Join Hold
                            </button>
                          }
                          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="openDetail(book)">
                            Details
                          </button>
                        </div>
                      </div>
                    </article>
                  }
                </div>
              } @else {
                <!-- Scannable List / Table View (Default for Faculty) -->
                <div class="table-card opac-list-card">
                  <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0 opac-table">
                      <thead>
                        <tr>
                          <th>Title &amp; author</th>
                          <th class="d-none d-md-table-cell">Category</th>
                          <th class="d-none d-xl-table-cell">Location</th>
                          <th>Availability</th>
                          <th class="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (book of displayedBooks(); track book.id) {
                          <tr>
                            <td>
                              <div class="opac-list-title">
                                <button type="button" class="opac-list-title__cover" (click)="openDetail(book)" aria-hidden="true" tabindex="-1">
                                  <app-book-cover [book]="book" size="sm" />
                                </button>
                                <div class="min-w-0">
                                  <button type="button" class="opac-title-btn fw-semibold d-block text-start" (click)="openDetail(book)">
                                    {{ book.title }}
                                  </button>
                                  <div class="small text-muted">
                                    {{ book.author }}
                                    @if (book.isbn) {
                                      <span class="d-none d-sm-inline"> &middot; ISBN {{ book.isbn }}</span>
                                    }
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td class="d-none d-md-table-cell">
                              @if (book.category) {
                                <button type="button" class="opac-chip opac-chip--tiny" (click)="setCategory(book.category)">
                                  {{ book.category }}
                                </button>
                              } @else {
                                <span class="text-muted">—</span>
                              }
                            </td>
                            <td class="d-none d-xl-table-cell small text-muted">
                              {{ book.locationLabel || '—' }}
                            </td>
                            <td>
                              <app-status-badge [status]="book.availableQuantity > 0 ? 'Available' : book.status" />
                              <div class="small text-muted tabular-nums mt-1">
                                {{ book.availableQuantity }} / {{ book.quantity }} available
                              </div>
                            </td>
                            <td class="text-end">
                              <div class="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="openDetail(book)">
                                  Details
                                </button>
                                @if (book.alreadyBorrowed) {
                                  <span class="inst-badge inst-badge--primary">Borrowed</span>
                                } @else if (book.availableQuantity > 0 && isTeacher()) {
                                  <button type="button" class="btn btn-sm btn-accent" (click)="addToCart(book, 1)">
                                    + Cart
                                  </button>
                                } @else if (book.availableQuantity > 0) {
                                  <button
                                    type="button"
                                    class="btn btn-sm btn-primary"
                                    [disabled]="busyBookId() === book.id"
                                    (click)="borrow(book)"
                                  >
                                    Borrow
                                  </button>
                                } @else if (waitlistIds().has(book.id)) {
                                  <button type="button" class="btn btn-sm btn-outline-secondary" disabled>
                                    On waitlist
                                  </button>
                                } @else {
                                  <button
                                    type="button"
                                    class="btn btn-sm btn-outline-primary"
                                    [disabled]="busyBookId() === book.id"
                                    (click)="joinHold(book.id, book.title)"
                                  >
                                    Join Hold
                                  </button>
                                }
                              </div>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              }

              <!-- Pagination Bar -->
              @if (totalPages() > 1 && !hasClientOnlyFilter()) {
                <nav class="opac-pagination" aria-label="Catalog pagination">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    [disabled]="page() <= 1 || loading()"
                    (click)="goToPage(page() - 1)"
                  >
                    Previous
                  </button>
                  <span class="small text-muted tabular-nums">
                    Page <strong>{{ page() }}</strong> of <strong>{{ totalPages() }}</strong>
                  </span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    [disabled]="page() >= totalPages() || loading()"
                    (click)="goToPage(page() + 1)"
                  >
                    Next
                  </button>
                  <select
                    class="form-select form-select-sm opac-per-page"
                    aria-label="Results per page"
                    [ngModel]="perPage()"
                    (ngModelChange)="setPerPage($event)"
                  >
                    <option [ngValue]="10">10 / page</option>
                    <option [ngValue]="20">20 / page</option>
                    <option [ngValue]="50">50 / page</option>
                  </select>
                </nav>
              }
            </section>
          </div>
        </div>
      </app-shell>

      <!-- Teacher Sticky Bulk Borrow Cart Bar -->
      @if (isTeacher() && cartCount() > 0 && !cartOpen()) {
        <div class="opac-cart-bar" role="region" aria-label="Borrow cart summary">
          <div class="opac-cart-bar__info">
            <app-ui-icon name="cart" size="sm" />
            <span>
              <strong class="tabular-nums">{{ cartCount() }}</strong>
              {{ cartCount() === 1 ? 'copy' : 'copies' }} across
              <strong class="tabular-nums">{{ cartLines().length }}</strong>
              {{ cartLines().length === 1 ? 'title' : 'titles' }}
            </span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-sm btn-outline-light" (click)="clearCart()">Clear</button>
            <button type="button" class="btn btn-sm btn-accent fw-semibold" (click)="cartOpen.set(true)">
              Review &amp; Submit
            </button>
          </div>
        </div>
      }

      <!-- Teacher Cart Slide-Over Drawer -->
      @if (isTeacher() && cartOpen()) {
        <div class="opac-drawer-backdrop" (click)="cartOpen.set(false)" aria-hidden="true"></div>
        <aside class="opac-drawer opac-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="opac-cart-title">
          <header class="opac-drawer__header">
            <div>
              <span class="opac-drawer__eyebrow">Faculty bulk request</span>
              <h2 id="opac-cart-title" class="h5 mb-0 fw-bold">Borrow Cart ({{ cartCount() }})</h2>
            </div>
            <button type="button" class="opac-icon-btn" aria-label="Close borrow cart" (click)="cartOpen.set(false)">
              <app-ui-icon name="close" size="sm" />
            </button>
          </header>

          <div class="opac-drawer__body">
            @if (cartError()) {
              <div class="alert alert-danger py-2 small" role="alert">{{ cartError() }}</div>
            }
            @if (cartLines().length === 0) {
              <app-empty-state
                icon="cart"
                title="Your borrow cart is empty"
                message="Add one or more available titles from the catalog or scan a copy barcode."
              />
            } @else {
              <ul class="opac-cart-list">
                @for (line of cartLines(); track line.title_id) {
                  <li class="opac-cart-item">
                    <div class="min-w-0">
                      <strong class="d-block text-truncate">{{ line.title }}</strong>
                      <div class="small text-muted">
                        {{ line.author || 'Unknown author' }} &middot;
                        <span class="tabular-nums">{{ line.available_quantity }} available</span>
                      </div>
                      @if (line.barcodes.length > 0) {
                        <div class="small mt-1">
                          @for (bc of line.barcodes; track bc) {
                            <code class="me-1">{{ bc }}</code>
                          }
                        </div>
                      }
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                      <div class="opac-qty-stepper">
                        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="stepCartLine(line.title_id, line.quantity - 1)" aria-label="Decrease quantity">&minus;</button>
                        <span class="tabular-nums fw-semibold">{{ line.quantity }}</span>
                        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="stepCartLine(line.title_id, line.quantity + 1)" [disabled]="line.quantity >= line.available_quantity" aria-label="Increase quantity">+</button>
                      </div>
                      <button type="button" class="opac-icon-btn text-danger" (click)="removeCartLine(line.title_id)" aria-label="Remove title from cart">
                        <app-ui-icon name="trash" size="sm" />
                      </button>
                    </div>
                  </li>
                }
              </ul>
              <div class="mt-3">
                <label class="form-label small fw-semibold" for="opac-cart-due-date">Preferred due date (optional)</label>
                <input
                  id="opac-cart-due-date"
                  type="date"
                  class="form-control"
                  [(ngModel)]="cartDueDate"
                />
                <div class="form-text">Leave blank to use the standard faculty loan period.</div>
              </div>
            }
          </div>

          <footer class="opac-drawer__footer">
            <button type="button" class="btn btn-outline-secondary" (click)="cartOpen.set(false)">Continue browsing</button>
            <button
              type="button"
              class="btn btn-accent flex-grow-1"
              [disabled]="cartLines().length === 0 || cartSubmitting()"
              (click)="submitCart()"
            >
              {{ cartSubmitting() ? 'Submitting…' : 'Submit Borrow Request' }}
            </button>
          </footer>
        </aside>
      }

      <!-- Book Record Detail Drawer -->
      <app-book-detail-drawer
        [book]="selectedBook()"
        [role]="role()"
        [waitlisted]="selectedBook() ? waitlistIds().has(selectedBook()!.id) : false"
        [busy]="selectedBook() ? busyBookId() === selectedBook()!.id : false"
        [reason]="selectedBookReason()"
        [similarBooks]="similarBooks()"
        (closed)="closeDetail()"
        (borrowBook)="borrow($event)"
        (addToCart)="addToCart($event.book, $event.quantity)"
        (joinHold)="joinHold($event.id, $event.title)"
        (selectBook)="openDetail($event)"
        (filterCategory)="applyCategoryFromDrawer($event)"
        (filterAuthor)="applyAuthorFromDrawer($event)"
        (searchKeyword)="applyKeywordFromDrawer($event)"
      />
    </div>
  `,
})
export class StudentSearchComponent implements OnInit {
  private readonly searchService = inject(StudentSearchService);
  private readonly reservationService = inject(ReservationService);
  private readonly toastService = inject(ToastService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly role = input<'student' | 'teacher'>('student');
  readonly isTeacher = () => this.role() === 'teacher';
  readonly sortOptions = CATALOG_SORT_OPTIONS;

  // Signal-backed query & filter state (keeps [(ngModel)] and direct property assignment reactive)
  private readonly queryState = signal('');
  private readonly categoryState = signal('');
  private readonly statusState = signal('');
  private readonly floorState = signal('');

  get query(): string {
    return this.queryState();
  }
  set query(value: string) {
    this.queryState.set(value);
  }

  get category(): string {
    return this.categoryState();
  }
  set category(value: string) {
    this.categoryState.set(value);
  }

  get status(): string {
    return this.statusState();
  }
  set status(value: string) {
    this.statusState.set(value);
  }

  get floor(): string {
    return this.floorState();
  }
  set floor(value: string) {
    this.floorState.set(value);
  }

  categoryFacetSearch = '';
  barcodeQuery = '';
  cartDueDate = '';

  // Reactive state
  readonly rawBooks = signal<NormalizedBook[]>([]);
  readonly recommendations = signal<NormalizedBook[]>([]);
  readonly personalizedRecs = signal(false);
  readonly knownCategories = signal<string[]>([]);
  readonly knownFloors = signal<string[]>([]);
  readonly serverTotal = signal(0);
  readonly page = signal(1);
  readonly perPage = signal(10);
  readonly sortKey = signal<CatalogSortKey>('newest');
  readonly viewMode = signal<CatalogViewMode>('grid');
  readonly recentSearches = signal<string[]>([]);
  readonly waitlistIds = signal<Set<number>>(new Set());

  readonly loading = signal(false);
  readonly recommendationsLoading = signal(false);
  readonly recommendationsExpanded = signal(true);
  readonly recsExplainerOpen = signal(false);
  readonly mobileFiltersOpen = signal(false);
  readonly barcodeOpen = signal(false);
  readonly barcodeLoading = signal(false);
  readonly barcodeError = signal('');
  readonly barcodeResult = signal<BarcodeCopyLookup | null>(null);

  readonly busyBookId = signal<number | null>(null);
  readonly feedback = signal('');
  readonly errorState = signal(false);
  readonly lastReceiptCode = signal('');

  readonly selectedBook = signal<NormalizedBook | null>(null);
  readonly selectedBookReason = signal('');

  // Teacher bulk borrow cart
  private readonly cart = new BulkBorrowCart();
  readonly cartLines = signal<CartLine[]>([]);
  readonly cartCount = signal(0);
  readonly cartOpen = signal(false);
  readonly cartSubmitting = signal(false);
  readonly cartError = signal('');

  private requestCounter = 0;

  // Derived signals
  readonly loadedBooks = computed(() => this.rawBooks());
  readonly categories = computed(() => this.facets().categories.map((c) => c.value));
  readonly floors = computed(() => this.facets().floors.map((f) => f.value));

  readonly hasClientOnlyFilter = computed(() => Boolean(this.category || this.floor));

  readonly facets = computed(() => {
    const mergedPool = this.dedupeBooks([...this.rawBooks(), ...this.recommendations()]);
    return buildFacets(mergedPool, this.knownCategories(), this.knownFloors());
  });

  readonly visibleCategoryFacets = computed(() => {
    const term = this.categoryFacetSearch.trim().toLowerCase();
    const list = this.facets().categories;
    return term ? list.filter((c) => c.label.toLowerCase().includes(term)) : list;
  });

  readonly displayedBooks = computed(() => {
    const filtered = filterBooksClientSide(this.rawBooks(), {
      category: this.category,
      floor: this.floor,
      status: this.status,
    });
    return sortBooks(filtered, this.sortKey());
  });

  readonly totalMatches = computed(() =>
    this.hasClientOnlyFilter() ? this.displayedBooks().length : this.serverTotal() || this.displayedBooks().length,
  );

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil((this.serverTotal() || 0) / this.perPage())),
  );

  readonly recommendationCopy = computed(() =>
    this.personalizedRecs()
      ? 'Based on your recent searches — available copies you have not borrowed yet.'
      : 'Newly added available books. Search a topic above to personalize these picks.',
  );

  readonly hasActiveFilters = computed(() =>
    Boolean(this.query.trim() || this.category || this.status || this.floor),
  );

  readonly activeFilterChips = computed<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];
    if (this.query.trim()) chips.push({ key: 'search', label: `"${this.query.trim()}"` });
    if (this.category) chips.push({ key: 'category', label: `Category: ${this.category}` });
    if (this.status) chips.push({ key: 'status', label: `Status: ${this.status}` });
    if (this.floor) chips.push({ key: 'floor', label: `Floor ${this.floor}` });
    return chips;
  });

  readonly similarBooks = computed(() => {
    const target = this.selectedBook();
    if (!target) return [];
    const pool = this.dedupeBooks([...this.rawBooks(), ...this.recommendations()]);
    return findSimilarBooks(target, pool, 4);
  });

  ngOnInit(): void {
    this.viewMode.set(loadViewMode(this.role()));
    this.recentSearches.set(loadRecentSearches(this.role()));
    this.hydrateFromQueryParams();
    void this.loadWaitlist();
    void this.loadRecommendations();
    void this.runSearch(false);
  }

  @HostListener('document:keydown', ['$event'])
  handleGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === '/' && !this.isTypingContext(event.target)) {
      event.preventDefault();
      this.searchInput()?.nativeElement.focus();
    } else if (event.key === 'Escape') {
      if (this.mobileFiltersOpen()) this.mobileFiltersOpen.set(false);
      else if (this.cartOpen()) this.cartOpen.set(false);
    }
  }

  async loadWaitlist(): Promise<void> {
    try {
      const response = await this.reservationService.list(this.role());
      const data = (response.data || {}) as { holds?: ActiveHoldSummary[] };
      this.waitlistIds.set(activeWaitlistIds(data.holds));
    } catch {
      this.waitlistIds.set(new Set());
    }
  }

  async loadRecommendations(): Promise<void> {
    this.recommendationsLoading.set(true);
    try {
      const response = await this.searchService.recommendations(this.role());
      const data = (response.data || {}) as {
        books?: BookTitleSummary[];
        personalized?: boolean;
      };
      const normalized = (Array.isArray(data.books) ? data.books : []).map(normalizeBook);
      this.recommendations.set(normalized);
      this.personalizedRecs.set(Boolean(data.personalized));
      this.mergeFacetMetadata(normalized);
    } catch {
      this.recommendations.set([]);
      this.personalizedRecs.set(false);
    } finally {
      this.recommendationsLoading.set(false);
    }
  }

  recReason(book: NormalizedBook): string {
    return explainRecommendation(book, this.recentSearches(), this.personalizedRecs());
  }

  submitSearch(): void {
    this.page.set(1);
    const trimmed = this.query.trim();
    if (trimmed) {
      this.recommendationsExpanded.set(false);
      this.recentSearches.set(saveRecentSearch(this.role(), trimmed));
    }
    this.syncQueryParams();
    void this.runSearch(Boolean(trimmed));
  }

  async runSearch(trackDeliberate: boolean): Promise<void> {
    const requestId = ++this.requestCounter;
    this.loading.set(true);
    try {
      const trimmed = this.query.trim();
      if (trackDeliberate && trimmed) {
        this.recentSearches.set(saveRecentSearch(this.role(), trimmed));
        void this.searchService
          .trackSearch(trimmed, this.role())
          .then(() => this.loadRecommendations())
          .catch(() => {});
      }

      const sortConfig = sortParamsForApi(this.sortKey());
      // Request a wider window when client-side category/floor filtering is active
      // because the backend catalog endpoint currently ignores category_name/floor.
      const effectivePerPage = this.hasClientOnlyFilter() ? 50 : this.perPage();
      const response = await this.searchService.search(
        {
          search: trimmed,
          category_name: this.category,
          status: this.status,
          floor: this.floor,
          sort: sortConfig.sort,
          dir: sortConfig.dir,
          page: this.hasClientOnlyFilter() ? 1 : this.page(),
          per_page: effectivePerPage,
        },
        this.role(),
      );

      if (requestId !== this.requestCounter) return;

      const data = (response.data || {}) as {
        books?: BookTitleSummary[];
        total?: number;
        categories?: string[];
        floors?: string[];
      };
      const normalized = (Array.isArray(data.books) ? data.books : []).map(normalizeBook);
      this.rawBooks.set(normalized);
      this.serverTotal.set(Number.isFinite(Number(data.total)) ? Number(data.total) : normalized.length);
      this.mergeFacetMetadata(
        normalized,
        Array.isArray(data.categories) ? data.categories : [],
        Array.isArray(data.floors) ? data.floors : [],
      );
    } catch (error) {
      if (requestId === this.requestCounter) {
        this.showError(error instanceof Error ? error.message : 'Unable to load books.');
      }
    } finally {
      if (requestId === this.requestCounter) {
        this.loading.set(false);
      }
    }
  }

  showAllBooks(): void {
    this.query = '';
    this.category = '';
    this.status = '';
    this.floor = '';
    this.categoryFacetSearch = '';
    this.page.set(1);
    this.recommendationsExpanded.set(true);
    this.mobileFiltersOpen.set(false);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  clearQueryOnly(): void {
    this.query = '';
    this.page.set(1);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setCategory(value: string): void {
    this.category = value;
    this.page.set(1);
    this.mobileFiltersOpen.set(false);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setStatus(value: string): void {
    this.status = value;
    this.page.set(1);
    this.mobileFiltersOpen.set(false);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setFloor(value: string): void {
    this.floor = value;
    this.page.set(1);
    this.mobileFiltersOpen.set(false);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  onFilterSelectChange(): void {
    this.page.set(1);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  removeFilter(key: ActiveFilterChip['key']): void {
    if (key === 'search') this.query = '';
    else if (key === 'category') this.category = '';
    else if (key === 'status') this.status = '';
    else if (key === 'floor') this.floor = '';
    this.page.set(1);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setSort(sort: CatalogSortKey): void {
    this.sortKey.set(sort);
    this.page.set(1);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setViewMode(mode: CatalogViewMode): void {
    this.viewMode.set(mode);
    saveViewMode(this.role(), mode);
  }

  goToPage(nextPage: number): void {
    const clamped = Math.max(1, Math.min(this.totalPages(), nextPage));
    if (clamped === this.page()) return;
    this.page.set(clamped);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  setPerPage(size: number): void {
    const next = Number(size) || 10;
    this.perPage.set(next);
    this.page.set(1);
    this.syncQueryParams();
    void this.runSearch(false);
  }

  applyRecentSearch(term: string): void {
    this.query = term;
    this.submitSearch();
  }

  deleteRecentSearch(term: string): void {
    this.recentSearches.set(removeRecentSearch(this.role(), term));
  }

  wipeRecentSearches(): void {
    clearRecentSearches(this.role());
    this.recentSearches.set([]);
  }

  filterByAuthor(author: string): void {
    if (!author || author === 'Unknown author') return;
    this.query = author;
    this.submitSearch();
  }

  // Detail drawer actions
  openDetail(book: NormalizedBook, reason = ''): void {
    this.selectedBook.set(book);
    this.selectedBookReason.set(reason);
  }

  closeDetail(): void {
    this.selectedBook.set(null);
    this.selectedBookReason.set('');
  }

  applyCategoryFromDrawer(cat: string): void {
    this.closeDetail();
    this.setCategory(cat);
  }

  applyAuthorFromDrawer(author: string): void {
    this.closeDetail();
    this.filterByAuthor(author);
  }

  applyKeywordFromDrawer(keyword: string): void {
    this.closeDetail();
    this.query = keyword;
    this.submitSearch();
  }

  // Barcode quick lookup
  toggleBarcodeLookup(): void {
    this.barcodeOpen.update((open) => !open);
    this.barcodeError.set('');
    this.barcodeResult.set(null);
  }

  async lookupByBarcode(): Promise<void> {
    const code = this.barcodeQuery.trim();
    if (!code) return;
    this.barcodeLoading.set(true);
    this.barcodeError.set('');
    this.barcodeResult.set(null);
    try {
      const response = await this.searchService.lookupBarcode(code, this.role());
      const copy = (response.data || null) as BarcodeCopyLookup | null;
      if (!copy) throw new Error('Book copy not found.');
      this.barcodeResult.set(copy);
    } catch (error) {
      this.barcodeError.set(error instanceof Error ? error.message : 'Unable to find that barcode.');
    } finally {
      this.barcodeLoading.set(false);
    }
  }

  async borrowBarcodeCopy(copy: BarcodeCopyLookup): Promise<void> {
    try {
      const response = await this.searchService.borrow(copy.barcode, '', this.role());
      const data = (response.data || {}) as { message?: string; transaction_code?: string };
      this.showSuccess(
        data.message || response.message || `Borrow request submitted for ${copy.title}.`,
        data.transaction_code || '',
      );
      this.barcodeQuery = '';
      this.barcodeResult.set(null);
      await Promise.all([this.runSearch(false), this.loadRecommendations()]);
    } catch (error) {
      this.barcodeError.set(error instanceof Error ? error.message : 'Unable to borrow this copy.');
    }
  }

  addBarcodeCopyToCart(copy: BarcodeCopyLookup): void {
    const added = this.cart.addTitle(
      {
        title_id: copy.title_id,
        title: copy.title,
        author: copy.author,
        available_quantity: copy.available_quantity ?? 1,
      },
      1,
      copy.barcode,
    );
    if (!added) {
      this.barcodeError.set(`Copy ${copy.barcode} is already in your cart or exceeds available copies.`);
      return;
    }
    this.syncCartSignals();
    this.toastService.show(`Added copy ${copy.barcode} to your borrow cart.`, 'success', 3000);
    this.barcodeQuery = '';
    this.barcodeResult.set(null);
  }

  // Borrow & Hold actions
  async borrow(book: NormalizedBook | BookTitleSummary): Promise<void> {
    const normalized = 'raw' in book ? book : normalizeBook(book);
    this.busyBookId.set(normalized.id);
    try {
      const response = await this.searchService.borrow(
        normalized.barcode || String(normalized.id),
        '',
        this.role(),
      );
      const data = (response.data || {}) as { message?: string; transaction_code?: string };
      this.showSuccess(
        data.message || response.message || `Borrow request submitted for ${normalized.title}.`,
        data.transaction_code || '',
      );
      this.closeDetail();
      await Promise.all([this.runSearch(false), this.loadRecommendations()]);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to borrow book.');
    } finally {
      this.busyBookId.set(null);
    }
  }

  async joinHold(titleId: number, title = ''): Promise<void> {
    if (!titleId || this.waitlistIds().has(titleId)) return;

    const proceed = await this.confirmationService.confirm({
      title: 'Join hold queue',
      message: `Join the hold waitlist for "${title || 'this book'}"? We'll notify you when a copy becomes available.`,
      confirmLabel: 'Join hold',
      confirmClass: this.isTeacher() ? 'btn-accent' : 'btn-primary',
    });
    if (!proceed) return;

    this.busyBookId.set(titleId);
    try {
      const response = await this.reservationService.join(this.role(), titleId);
      this.waitlistIds.update((current) => {
        const next = new Set(current);
        next.add(titleId);
        return next;
      });
      const data = (response.data || {}) as { message?: string };
      this.showSuccess(data.message || response.message || 'You have joined the hold queue.');
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to join hold queue.');
    } finally {
      this.busyBookId.set(null);
    }
  }

  // Teacher bulk cart actions
  addToCart(book: NormalizedBook, quantity = 1): void {
    const added = this.cart.addTitle(
      {
        title_id: book.id,
        title: book.title,
        author: book.author,
        available_quantity: book.availableQuantity,
      },
      quantity,
      book.barcode,
    );
    if (!added) {
      this.showError(`No more available copies of "${book.title}" can be added to your cart.`);
      return;
    }
    this.syncCartSignals();
    this.cartError.set('');
    this.closeDetail();
    this.toastService.show(`Added ${quantity} ${quantity === 1 ? 'copy' : 'copies'} of "${book.title}" to cart.`, 'success', 3000);
  }

  stepCartLine(titleId: number, nextQuantity: number): void {
    this.cart.setQuantity(titleId, nextQuantity);
    this.syncCartSignals();
  }

  removeCartLine(titleId: number): void {
    this.cart.removeTitle(titleId);
    this.syncCartSignals();
  }

  clearCart(): void {
    this.cart.clear();
    this.cartDueDate = '';
    this.cartError.set('');
    this.syncCartSignals();
  }

  async submitCart(): Promise<void> {
    if (this.cart.totalQuantity() === 0) {
      this.cartError.set('Add at least one book to your cart.');
      return;
    }
    this.cartSubmitting.set(true);
    this.cartError.set('');
    try {
      const response = await this.searchService.borrowBulk(this.cart.items(), this.cartDueDate, 'teacher');
      const data = (response.data || {}) as { message?: string; transaction_code?: string };
      this.clearCart();
      this.cartOpen.set(false);
      this.showSuccess(
        data.message || response.message || 'Bulk borrow request submitted.',
        data.transaction_code || '',
      );
      await Promise.all([this.runSearch(false), this.loadRecommendations()]);
    } catch (error) {
      this.cartError.set(error instanceof Error ? error.message : 'Unable to submit bulk borrow request.');
    } finally {
      this.cartSubmitting.set(false);
    }
  }

  private syncCartSignals(): void {
    this.cartLines.set(this.cart.linesForDisplay());
    this.cartCount.set(this.cart.totalQuantity());
  }

  private mergeFacetMetadata(books: NormalizedBook[], extraCats: string[] = [], extraFloors: string[] = []): void {
    const cats = new Set(this.knownCategories());
    const flrs = new Set(this.knownFloors());
    for (const c of extraCats) if (c) cats.add(c);
    for (const f of extraFloors) if (f) flrs.add(f);
    for (const b of books) {
      if (b.category) cats.add(b.category);
      if (b.floor) flrs.add(b.floor);
    }
    this.knownCategories.set(Array.from(cats));
    this.knownFloors.set(Array.from(flrs));
  }

  private dedupeBooks(books: NormalizedBook[]): NormalizedBook[] {
    const seen = new Set<number>();
    const unique: NormalizedBook[] = [];
    for (const book of books) {
      if (!book.id || seen.has(book.id)) continue;
      seen.add(book.id);
      unique.push(book);
    }
    return unique;
  }

  private hydrateFromQueryParams(): void {
    const qp = this.route.snapshot?.queryParamMap;
    if (!qp) return;
    this.query = qp.get('search') || '';
    this.category = qp.get('category') || qp.get('category_name') || '';
    const statusParam = qp.get('status') || '';
    this.status = ['Available', 'Borrowed', 'Reserved'].includes(statusParam) ? statusParam : '';
    this.floor = qp.get('floor') || '';
    const sortParam = qp.get('sort') as CatalogSortKey | null;
    if (sortParam && this.sortOptions.some((o) => o.value === sortParam)) {
      this.sortKey.set(sortParam);
    }
    const pageParam = Number(qp.get('page') || 1);
    if (Number.isInteger(pageParam) && pageParam > 0) this.page.set(pageParam);
    const perPageParam = Number(qp.get('per_page') || 10);
    if ([10, 20, 50].includes(perPageParam)) this.perPage.set(perPageParam);
    if (this.hasActiveFilters()) {
      this.recommendationsExpanded.set(false);
    }
  }

  private syncQueryParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.query.trim() || null,
        category: this.category || null,
        status: this.status || null,
        floor: this.floor || null,
        sort: this.sortKey() !== 'newest' ? this.sortKey() : null,
        page: this.page() > 1 ? this.page() : null,
        per_page: this.perPage() !== 10 ? this.perPage() : null,
      },
      replaceUrl: true,
    });
  }

  private isTypingContext(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  }

  private showSuccess(message: string, receiptCode = ''): void {
    this.errorState.set(false);
    this.feedback.set(message);
    this.lastReceiptCode.set(receiptCode);
    this.toastService.show(message, 'success', 4000);
  }

  private showError(message: string): void {
    this.errorState.set(true);
    this.lastReceiptCode.set('');
    this.feedback.set(message);
    this.toastService.show(message, 'danger', 5000);
  }
}
