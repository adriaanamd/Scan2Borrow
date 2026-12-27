import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { SessionService } from '../../../../core/auth/session.service';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import {
  ApiDocsCatalogPayload,
  ApiEndpointItem,
  ApiServerOption,
  AuthFilterLevel,
  HttpMethod,
} from '../../models/api-docs.models';
import {
  BackupRecordRow,
  BackupRestoreResult,
} from '../../models/staff.models';
import { AdminBackupService, ApiDocsService } from '../../services/staff-admin.services';
import { ApiDocsAuthorizeModalComponent } from './api-docs-authorize-modal.component';
import { ApiDocsModelsComponent } from './api-docs-models.component';
import { ApiDocsOperationComponent } from './api-docs-operation.component';
import {
  API_METHOD_ORDER,
  buildOpenApiDocument,
  classifyAuth,
  defaultServerOptions,
  endpointKey,
  groupEndpointsByTag,
  normalizeMethod,
} from './api-docs.utils';

@Component({
  selector: 'app-api-docs-page',
  imports: [
    AppShellComponent,
    UiIconComponent,
    ApiDocsOperationComponent,
    ApiDocsAuthorizeModalComponent,
    ApiDocsModelsComponent,
  ],
  template: `
    <app-shell title="Developer" role="admin" accessProfile="system_admin">
      <div class="api-docs-page swagger-ui-shell" data-page="admin-api-docs">
        <div class="staff-management__tabs mb-3" role="tablist" aria-label="Developer tools">
          <button
            type="button"
            id="tab-api-docs"
            class="staff-management__tab"
            [class.is-active]="activeTab() === 'api-docs'"
            [attr.aria-selected]="activeTab() === 'api-docs'"
            role="tab"
            (click)="activeTab.set('api-docs')"
          >
            API Docs
          </button>
          <button
            type="button"
            id="tab-backup-restore"
            class="staff-management__tab"
            [class.is-active]="activeTab() === 'backup-restore'"
            [attr.aria-selected]="activeTab() === 'backup-restore'"
            role="tab"
            (click)="openBackupTab()"
          >
            Backup &amp; Restore
          </button>
        </div>

        @if (activeTab() === 'api-docs') {
        <!-- Swagger Info Hero -->
        <header class="swagger-hero">
          <div class="swagger-hero__top">
            <div class="swagger-hero__identity">
              <div class="swagger-hero__title-row">
                <h2>{{ catalogTitle() }}</h2>
                <span class="swagger-pill swagger-pill--version">1.0.0</span>
                <span class="swagger-pill swagger-pill--oas">OAS {{ openApiVersion() }}</span>
              </div>
              <p class="swagger-hero__subtitle">
                Interactive Swagger-style reference for the Scan2Borrow modular monolith API.
                Browse endpoints by tag, inspect parameters and response schemas, or execute live requests with your active session.
              </p>
              <div class="swagger-hero__source">
                <span class="swagger-hero__source-label">Spec source:</span>
                <code>/scan2borrow/api/admin/api-docs</code>
              </div>
            </div>

            <div class="swagger-hero__actions">
              <button
                type="button"
                class="swagger-btn swagger-btn--authorize"
                [class.is-authorized]="isAuthenticated()"
                (click)="authModalOpen.set(true)"
              >
                <app-ui-icon name="key" size="sm" />
                <span>{{ isAuthenticated() ? 'Authorize' : 'Sign-in status' }}</span>
              </button>
              <button
                type="button"
                class="swagger-btn"
                [disabled]="endpoints().length === 0"
                (click)="downloadOpenApiJson()"
              >
                <app-ui-icon name="download" size="sm" />
                <span>OpenAPI JSON</span>
              </button>
              <button
                type="button"
                class="swagger-btn"
                [disabled]="loading()"
                (click)="loadCatalog()"
              >
                <app-ui-icon name="history" size="sm" />
                <span>Reload</span>
              </button>
            </div>
          </div>

          <div class="swagger-servers-bar">
            <label for="swagger-server-select">Servers</label>
            <select
              id="swagger-server-select"
              class="form-select form-select-sm"
              [value]="selectedServer()"
              (change)="onServerChange($event)"
            >
              @for (server of servers; track server.url) {
                <option [value]="server.url">{{ server.label }} — {{ server.description }}</option>
              }
            </select>
          </div>
        </header>

        <!-- Summary Stats Strip -->
        @if (!loading() && !errorMessage()) {
          <section class="swagger-stats" aria-label="API catalog summary">
            <div class="swagger-stat">
              <span class="swagger-stat__label">Operations</span>
              <strong class="swagger-stat__value">{{ endpoints().length }}</strong>
            </div>
            <div class="swagger-stat">
              <span class="swagger-stat__label">Tags</span>
              <strong class="swagger-stat__value">{{ tagEntries().length }}</strong>
            </div>
            <div class="swagger-stat">
              <span class="swagger-stat__label">GET</span>
              <strong class="swagger-stat__value swagger-stat__value--get">{{ methodCounts().GET }}</strong>
            </div>
            <div class="swagger-stat">
              <span class="swagger-stat__label">POST</span>
              <strong class="swagger-stat__value swagger-stat__value--post">{{ methodCounts().POST }}</strong>
            </div>
            <div class="swagger-stat">
              <span class="swagger-stat__label">Protected</span>
              <strong class="swagger-stat__value">{{ protectedCount() }}</strong>
            </div>
          </section>
        }

        <!-- Loading State -->
        @if (loading()) {
          <div class="api-docs-empty swagger-state" role="status">
            <div class="swagger-spinner" aria-hidden="true"></div>
            <p>Loading OpenAPI catalog from <code>/scan2borrow/api/admin/api-docs</code>...</p>
          </div>
        } @else if (errorMessage()) {
          <!-- Error State -->
          <div class="api-docs-empty swagger-state swagger-state--error" role="alert">
            <app-ui-icon name="warning" size="lg" />
            <h3>Unable to load API documentation</h3>
            <p>{{ errorMessage() }}</p>
            <button type="button" class="btn btn-primary btn-sm" (click)="loadCatalog()">
              Retry
            </button>
          </div>
        } @else {
          <!-- Main Explorer Layout -->
          <div class="api-docs-layout">
            <aside class="api-docs-tags" aria-label="API tags">
              <h2>Tags</h2>
              <div class="api-docs-tag-list">
                <button
                  type="button"
                  class="api-docs-tag"
                  [class.is-active]="selectedTag() === ''"
                  (click)="selectTag('')"
                >
                  <span>All tags</span>
                  <span class="api-docs-tag-count">{{ endpoints().length }}</span>
                </button>
                @for (entry of tagEntries(); track entry.tag) {
                  <button
                    type="button"
                    class="api-docs-tag"
                    [class.is-active]="selectedTag() === entry.tag"
                    (click)="selectTag(entry.tag)"
                  >
                    <span>{{ entry.tag }}</span>
                    <span class="api-docs-tag-count">{{ entry.count }}</span>
                  </button>
                }
              </div>
              <div class="api-docs-tags__footer">
                <a href="#api-docs-schemas" class="api-docs-schema-link">
                  <app-ui-icon name="docs" size="sm" />
                  <span>Jump to Schemas</span>
                </a>
              </div>
            </aside>

            <section class="api-docs-main" aria-label="API operations">
              <!-- Toolbar -->
              <div class="swagger-toolbar">
                <div class="swagger-toolbar__row">
                  <div class="swagger-search-wrap">
                    <app-ui-icon name="search" size="sm" />
                    <input
                      id="api-docs-search"
                      type="search"
                      class="form-control form-control-sm"
                      placeholder="Filter by path, summary, description, tag, or method..."
                      aria-label="Filter API operations"
                      [value]="searchQuery()"
                      (input)="onSearchInput($event)"
                    />
                    @if (searchQuery()) {
                      <button
                        type="button"
                        class="swagger-search-clear"
                        aria-label="Clear search"
                        (click)="searchQuery.set('')"
                      >
                        <app-ui-icon name="close" size="sm" />
                      </button>
                    }
                  </div>

                  <select
                    class="form-select form-select-sm swagger-auth-filter"
                    aria-label="Filter by access level"
                    [value]="selectedAuth()"
                    (change)="onAuthChange($event)"
                  >
                    <option value="all">All access levels</option>
                    <option value="public">Public</option>
                    <option value="session">Session</option>
                    <option value="borrower">Borrower</option>
                    <option value="guest">Guest</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin only</option>
                  </select>
                </div>

                <div class="swagger-toolbar__row swagger-toolbar__row--sub">
                  <div class="swagger-method-filters" role="group" aria-label="Filter by HTTP method">
                    <button
                      type="button"
                      class="swagger-filter-pill"
                      [class.is-active]="selectedMethod() === 'ALL'"
                      (click)="selectedMethod.set('ALL')"
                    >
                      ALL
                    </button>
                    @for (method of availableMethods(); track method) {
                      <button
                        type="button"
                        class="swagger-filter-pill"
                        [class]="'swagger-filter-pill--' + method.toLowerCase()"
                        [class.is-active]="selectedMethod() === method"
                        (click)="selectedMethod.set(method)"
                      >
                        {{ method }}
                      </button>
                    }
                  </div>

                  <div class="swagger-toolbar__right">
                    <span class="api-docs-status" role="status">
                      {{ filteredEndpoints().length }} of {{ endpoints().length }} operations
                    </span>
                    <button
                      type="button"
                      class="swagger-link-btn"
                      [disabled]="filteredEndpoints().length === 0"
                      (click)="toggleExpandAll()"
                    >
                      {{ allFilteredExpanded() ? 'Collapse all' : 'Expand all' }}
                    </button>
                    @if (hasActiveFilters()) {
                      <button type="button" class="swagger-link-btn" (click)="resetFilters()">
                        Reset filters
                      </button>
                    }
                  </div>
                </div>
              </div>

              <!-- Grouped Swagger Operations -->
              @if (groupedEndpoints().length === 0) {
                <div class="api-docs-empty swagger-state">
                  <app-ui-icon name="filter" size="lg" />
                  <h3>No matching operations</h3>
                  <p>Try widening your search text, HTTP method, tag, or access level filter.</p>
                  <button type="button" class="btn btn-outline-primary btn-sm" (click)="resetFilters()">
                    Reset filters
                  </button>
                </div>
              } @else {
                @for (group of groupedEndpoints(); track group.tag) {
                  <section class="api-docs-group" [id]="'api-docs-group-' + group.slug">
                    <div class="api-docs-group-title">
                      <button
                        type="button"
                        class="swagger-group-toggle"
                        [attr.aria-expanded]="!isTagCollapsed(group.tag)"
                        (click)="toggleTagCollapsed(group.tag)"
                      >
                        <h2>{{ group.tag }}</h2>
                        <span class="swagger-group-count">
                          {{ group.endpoints.length }} operation{{ group.endpoints.length === 1 ? '' : 's' }}
                        </span>
                        <span class="swagger-op__chevron" aria-hidden="true">
                          {{ isTagCollapsed(group.tag) ? '▸' : '▾' }}
                        </span>
                      </button>
                    </div>

                    @if (!isTagCollapsed(group.tag)) {
                      <div class="swagger-group-ops">
                        @for (endpoint of group.endpoints; track opTrackKey(endpoint)) {
                          <app-api-docs-operation
                            [endpoint]="endpoint"
                            [expanded]="isOperationExpanded(endpoint)"
                            [serverBaseUrl]="selectedServer()"
                            (toggled)="toggleOperation(endpoint)"
                          />
                        }
                      </div>
                    }
                  </section>
                }
              }

              <!-- Schemas / Models Section -->
              <app-api-docs-models />
            </section>
          </div>
        }

        <app-api-docs-authorize-modal
          [open]="authModalOpen()"
          [authenticated]="isAuthenticated()"
          [userName]="identityName()"
          [role]="identityRole()"
          [accessProfile]="identityAccessProfile()"
          [csrfToken]="csrfToken()"
          (closed)="authModalOpen.set(false)"
        />
        } @else {
          <section class="table-card mb-4 staff-management__section" id="backup-restore-panel">
            <div class="staff-management__section-heading">
              <div>
                <div class="section-title mb-1"><span class="dot"></span> Database Backup &amp; Restore</div>
                <p class="staff-management__section-description mb-0">
                  Create integrity-verified JSON snapshots, download archives, or restore and verify a previous backup.
                </p>
              </div>
              <button
                type="button"
                id="btn-create-backup"
                class="btn btn-primary"
                [disabled]="backupBusy()"
                (click)="createBackup()"
              >
                {{ backupBusy() ? 'Working…' : 'Create Backup' }}
              </button>
            </div>

            @if (backupFeedback()) {
              <div
                class="alert mb-3"
                [class.alert-success]="!backupFeedbackIsError()"
                [class.alert-danger]="backupFeedbackIsError()"
                role="status"
              >
                {{ backupFeedback() }}
              </div>
            }

            @if (lastRestoreResult(); as result) {
              <div
                id="backup-restore-verification"
                class="alert mb-3"
                [class.alert-success]="result.verified"
                [class.alert-warning]="!result.verified"
                role="region"
                aria-label="Restore verification summary"
              >
                <strong>{{ result.verified ? 'Restore verified' : 'Verification mismatch' }}</strong>
                &mdash; Restored {{ result.restored_rows }} rows across {{ result.restored_tables }} tables.
                <div class="small mt-1">
                  Checksum: <code id="backup-verified-checksum">{{ result.checksum }}</code>
                </div>
              </div>
            }

            <div class="table-responsive mb-4">
              <table id="backups-table" class="table table-hover align-middle staff-management__table">
                <thead>
                  <tr>
                    <th>Backup File</th>
                    <th>Created</th>
                    <th>Tables</th>
                    <th>Rows</th>
                    <th>Checksum (SHA-256)</th>
                    <th class="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @if (backups().length === 0) {
                    <tr><td colspan="6" class="text-center text-muted py-4">No backups created yet.</td></tr>
                  } @else {
                    @for (backup of backups(); track backup.id) {
                      <tr>
                        <td><code>{{ backup.filename }}</code></td>
                        <td class="text-muted small">{{ backup.created_at }}</td>
                        <td>{{ backup.table_count }}</td>
                        <td>{{ backup.total_rows }}</td>
                        <td><code [title]="backup.checksum">{{ shortChecksum(backup.checksum) }}</code></td>
                        <td class="text-end">
                          <div class="d-inline-flex gap-2">
                            <a
                              class="btn btn-outline-secondary btn-sm"
                              [href]="backupDownloadUrl(backup.id)"
                            >
                              Download
                            </a>
                            <button
                              type="button"
                              class="btn btn-outline-primary btn-sm"
                              [disabled]="backupBusy()"
                              (click)="restoreBackup(backup.id)"
                            >
                              Restore
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <div class="border-top pt-3">
              <label class="form-label fw-semibold" for="backup-upload-input">Restore from backup file (.json)</label>
              <div class="d-flex gap-2 flex-wrap align-items-center">
                <input
                  id="backup-upload-input"
                  type="file"
                  accept="application/json,.json"
                  class="form-control"
                  style="max-width: 24rem;"
                  (change)="onBackupFileSelected($event)"
                />
                <button
                  type="button"
                  id="btn-restore-upload"
                  class="btn btn-accent"
                  [disabled]="!uploadedBackupJson() || backupBusy()"
                  (click)="restoreUploadedBackup()"
                >
                  Restore Uploaded File
                </button>
              </div>
              <div class="form-text">
                Uploaded backups are verified against the Scan2Borrow schema, table allowlist, and SHA-256 checksum before restoring.
              </div>
            </div>
          </section>
        }
      </div>
    </app-shell>
  `,
})
export class ApiDocsComponent implements OnInit {
  private readonly apiDocsService = inject(ApiDocsService);
  private readonly backupService = inject(AdminBackupService);
  private readonly session = inject(SessionService);

  readonly activeTab = signal<'api-docs' | 'backup-restore'>('api-docs');
  readonly backups = signal<BackupRecordRow[]>([]);
  readonly backupBusy = signal(false);
  readonly uploadedBackupJson = signal('');
  readonly lastRestoreResult = signal<BackupRestoreResult | null>(null);
  readonly backupFeedback = signal('');
  readonly backupFeedbackIsError = signal(false);

  readonly servers: ApiServerOption[] = defaultServerOptions();

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly catalog = signal<ApiDocsCatalogPayload | null>(null);

  readonly searchQuery = signal('');
  readonly selectedTag = signal('');
  readonly selectedMethod = signal<'ALL' | HttpMethod>('ALL');
  readonly selectedAuth = signal<AuthFilterLevel>('all');
  readonly selectedServer = signal(this.servers[0]?.url || '/scan2borrow');

  readonly expandedKeys = signal<Set<string>>(new Set());
  readonly collapsedTags = signal<Set<string>>(new Set());
  readonly authModalOpen = signal(false);

  readonly catalogTitle = computed(() => this.catalog()?.title || 'Scan2Borrow API');
  readonly openApiVersion = computed(() => this.catalog()?.openapi || '3.0.3');
  readonly endpoints = computed<ApiEndpointItem[]>(() => {
    const list = this.catalog()?.endpoints;
    return Array.isArray(list) ? list : [];
  });

  readonly identity = computed(() => this.session.identity());
  readonly isAuthenticated = computed(() => !!this.identity()?.role);
  readonly identityName = computed(() => String(this.identity()?.name || ''));
  readonly identityRole = computed(() => String(this.identity()?.role || ''));
  readonly identityAccessProfile = computed(() => String(this.identity()?.access_profile || ''));
  readonly csrfToken = computed(() =>
    typeof this.apiDocsService.csrfToken === 'function' ? this.apiDocsService.csrfToken() : '',
  );

  readonly tagEntries = computed(() => {
    const counts = new Map<string, number>();
    for (const ep of this.endpoints()) {
      const tag = ep.tag || 'General';
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([tag, count]) => ({ tag, count }));
  });

  readonly availableMethods = computed<HttpMethod[]>(() => {
    const present = new Set<HttpMethod>();
    for (const ep of this.endpoints()) {
      present.add(normalizeMethod(ep.method));
    }
    return API_METHOD_ORDER.filter((m) => present.has(m));
  });

  readonly methodCounts = computed(() => {
    const counts = { GET: 0, POST: 0, PUT: 0, PATCH: 0, DELETE: 0 };
    for (const ep of this.endpoints()) {
      const m = normalizeMethod(ep.method);
      counts[m] += 1;
    }
    return counts;
  });

  readonly protectedCount = computed(
    () => this.endpoints().filter((ep) => classifyAuth(ep.auth).locked).length,
  );

  readonly filteredEndpoints = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tag = this.selectedTag();
    const method = this.selectedMethod();
    const auth = this.selectedAuth();

    return this.endpoints().filter((ep) => {
      if (tag && (ep.tag || 'General') !== tag) return false;
      if (method !== 'ALL' && normalizeMethod(ep.method) !== method) return false;
      if (auth !== 'all' && classifyAuth(ep.auth).level !== auth) return false;
      if (!q) return true;
      const haystack = [ep.tag, ep.method, ep.path, ep.summary, ep.description, ep.auth, ...(ep.parameters || [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  });

  readonly groupedEndpoints = computed(() => groupEndpointsByTag(this.filteredEndpoints()));

  readonly hasActiveFilters = computed(
    () =>
      !!this.searchQuery().trim() ||
      !!this.selectedTag() ||
      this.selectedMethod() !== 'ALL' ||
      this.selectedAuth() !== 'all',
  );

  readonly allFilteredExpanded = computed(() => {
    const items = this.filteredEndpoints();
    if (items.length === 0) return false;
    const open = this.expandedKeys();
    return items.every((ep) => open.has(endpointKey(ep)));
  });

  ngOnInit(): void {
    void this.loadCatalog();
  }

  async loadCatalog(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      const payload = await this.apiDocsService.load();
      const data = payload?.data;
      if (!data || !Array.isArray(data.endpoints)) {
        throw new Error('The API documentation payload was missing its endpoint catalog.');
      }
      this.catalog.set(data);
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Unable to load API documentation.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  selectTag(tag: string): void {
    this.selectedTag.set(tag);
    if (tag) {
      this.collapsedTags.update((prev) => {
        const next = new Set(prev);
        next.delete(tag);
        return next;
      });
    }
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchQuery.set(target?.value ?? '');
  }

  onAuthChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    this.selectedAuth.set((target?.value as AuthFilterLevel) || 'all');
  }

  onServerChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    if (target?.value) this.selectedServer.set(target.value);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedTag.set('');
    this.selectedMethod.set('ALL');
    this.selectedAuth.set('all');
  }

  opTrackKey(endpoint: ApiEndpointItem): string {
    return endpointKey(endpoint);
  }

  isOperationExpanded(endpoint: ApiEndpointItem): boolean {
    return this.expandedKeys().has(endpointKey(endpoint));
  }

  toggleOperation(endpoint: ApiEndpointItem): void {
    const key = endpointKey(endpoint);
    this.expandedKeys.update((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  toggleExpandAll(): void {
    const items = this.filteredEndpoints();
    if (this.allFilteredExpanded()) {
      this.expandedKeys.update((prev) => {
        const next = new Set(prev);
        items.forEach((ep) => next.delete(endpointKey(ep)));
        return next;
      });
      return;
    }
    this.collapsedTags.set(new Set());
    this.expandedKeys.update((prev) => {
      const next = new Set(prev);
      items.forEach((ep) => next.add(endpointKey(ep)));
      return next;
    });
  }

  isTagCollapsed(tag: string): boolean {
    return this.collapsedTags().has(tag);
  }

  toggleTagCollapsed(tag: string): void {
    this.collapsedTags.update((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  downloadOpenApiJson(): void {
    const current = this.catalog();
    if (!current || typeof URL === 'undefined' || typeof Blob === 'undefined') return;
    const spec = buildOpenApiDocument(current, this.selectedServer());
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'scan2borrow-openapi-3.0.3.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  openBackupTab(): void {
    this.activeTab.set('backup-restore');
    void this.loadBackups();
  }

  async loadBackups(): Promise<void> {
    try {
      const response = await this.backupService.list();
      const data = (response.data || {}) as { backups?: BackupRecordRow[] };
      this.backups.set(Array.isArray(data.backups) ? data.backups : []);
    } catch (error) {
      this.setBackupFeedback(error instanceof Error ? error.message : 'Could not load backups.', true);
    }
  }

  async createBackup(): Promise<void> {
    this.backupBusy.set(true);
    try {
      const response = await this.backupService.create();
      this.setBackupFeedback(response.message || 'Backup created successfully.', false);
      await this.loadBackups();
    } catch (error) {
      this.setBackupFeedback(error instanceof Error ? error.message : 'Could not create backup.', true);
    } finally {
      this.backupBusy.set(false);
    }
  }

  async restoreBackup(id: string): Promise<void> {
    this.backupBusy.set(true);
    try {
      const response = await this.backupService.restoreById(id);
      const data = (response.data || null) as BackupRestoreResult | null;
      this.lastRestoreResult.set(data);
      this.setBackupFeedback(response.message || 'Backup restored and verified.', !data?.verified);
      await this.loadBackups();
    } catch (error) {
      this.setBackupFeedback(error instanceof Error ? error.message : 'Could not restore backup.', true);
    } finally {
      this.backupBusy.set(false);
    }
  }

  onBackupFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.uploadedBackupJson.set('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.uploadedBackupJson.set(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      this.uploadedBackupJson.set('');
      this.setBackupFeedback('Unable to read the selected backup file.', true);
    };
    reader.readAsText(file);
  }

  async restoreUploadedBackup(): Promise<void> {
    const json = this.uploadedBackupJson().trim();
    if (!json) return;
    this.backupBusy.set(true);
    try {
      const response = await this.backupService.restoreFromJson(json);
      const data = (response.data || null) as BackupRestoreResult | null;
      this.lastRestoreResult.set(data);
      this.uploadedBackupJson.set('');
      this.setBackupFeedback(response.message || 'Backup restored and verified.', !data?.verified);
      await this.loadBackups();
    } catch (error) {
      this.setBackupFeedback(error instanceof Error ? error.message : 'Could not restore uploaded backup.', true);
    } finally {
      this.backupBusy.set(false);
    }
  }

  backupDownloadUrl(id: string): string {
    return this.backupService.downloadUrl(id);
  }

  shortChecksum(checksum: string): string {
    return checksum.length > 16 ? `${checksum.slice(0, 12)}…` : checksum;
  }

  private setBackupFeedback(message: string, isError: boolean): void {
    this.backupFeedback.set(message);
    this.backupFeedbackIsError.set(isError);
  }
}
