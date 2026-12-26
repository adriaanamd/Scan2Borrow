import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ApiEndpointItem, ApiExecutionResult } from '../../models/api-docs.models';
import { ApiDocsService } from '../../services/staff-admin.services';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import {
  buildCurlSnippet,
  buildFetchSnippet,
  classifyAuth,
  inferResponses,
  isMutatingMethod,
  normalizeMethod,
  parseParameters,
} from './api-docs.utils';

@Component({
  selector: 'app-api-docs-operation',
  imports: [UiIconComponent],
  template: `
    <article
      class="swagger-op"
      [class]="operationModifierClass()"
      [class.is-open]="expanded()"
      [attr.data-method]="method()"
      [attr.data-path]="endpoint().path"
    >
      <div class="swagger-op__summary-row">
        <button
          type="button"
          class="swagger-op__toggle"
          [attr.aria-expanded]="expanded()"
          [attr.aria-controls]="panelId()"
          (click)="toggled.emit()"
        >
          <span class="swagger-method-badge" [class]="methodBadgeClass()">{{ method() }}</span>
          <span class="swagger-op__path">{{ endpoint().path }}</span>
          <span class="swagger-op__summary">{{ endpoint().summary }}</span>
          <span class="swagger-op__meta">
            <span
              class="swagger-auth-pill"
              [class.is-locked]="authMeta().locked"
              [attr.title]="authMeta().label"
            >
              @if (authMeta().locked) {
                <app-ui-icon name="key" size="sm" />
              }
              <span>{{ authMeta().shortLabel }}</span>
            </span>
            <span class="swagger-op__chevron" aria-hidden="true">{{ expanded() ? '▾' : '▸' }}</span>
          </span>
        </button>
        <button
          type="button"
          class="swagger-copy-btn"
          [attr.aria-label]="'Copy path ' + endpoint().path"
          [title]="copiedPath() ? 'Copied!' : 'Copy path'"
          (click)="copyPath($event)"
        >
          <app-ui-icon [name]="copiedPath() ? 'check' : 'copy'" size="sm" />
        </button>
      </div>

      @if (expanded()) {
        <div class="swagger-op__body" [id]="panelId()">
          <div class="swagger-op__intro">
            <p class="swagger-op__description">{{ endpoint().description }}</p>
            <div class="swagger-op__chips">
              <span class="swagger-meta-chip">
                <strong>Tag:</strong> {{ endpoint().tag }}
              </span>
              <span class="swagger-meta-chip">
                <strong>Auth:</strong> {{ authMeta().label }}
              </span>
              @if (isMutating()) {
                <span class="swagger-meta-chip swagger-meta-chip--csrf">
                  CSRF token required
                </span>
              }
            </div>
          </div>

          <section class="swagger-section" aria-label="Parameters">
            <div class="swagger-section__header">
              <h4>Parameters</h4>
              <div class="swagger-section__actions">
                @if (parameters().length > 0) {
                  <span class="swagger-section__count">{{ parameters().length }} field{{ parameters().length === 1 ? '' : 's' }}</span>
                }
                <button
                  type="button"
                  class="swagger-try-btn"
                  [class.is-active]="tryItOut()"
                  (click)="toggleTryItOut()"
                >
                  {{ tryItOut() ? 'Cancel' : 'Try it out' }}
                </button>
              </div>
            </div>

            @if (parameters().length === 0) {
              <p class="swagger-section__empty">No parameters required.</p>
            } @else {
              <div class="swagger-table-wrap">
                <table class="swagger-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (param of parameters(); track param.in + ':' + param.name) {
                      <tr>
                        <td class="swagger-param__name-col">
                          <div class="swagger-param__name">
                            <code>{{ param.name }}</code>
                            @if (param.required) {
                              <span class="swagger-param__required">* required</span>
                            }
                          </div>
                          <div class="swagger-param__type">{{ param.type }}</div>
                          <div class="swagger-param__in">({{ param.in }})</div>
                        </td>
                        <td>
                          <p class="swagger-param__desc">{{ param.description }}</p>
                          @if (tryItOut()) {
                            @if (param.isCsrf) {
                              <div class="swagger-param__auto-csrf">
                                <app-ui-icon name="key" size="sm" />
                                <span>Attached automatically from your active session</span>
                              </div>
                            } @else if (param.enumValues?.length) {
                              <select
                                class="form-select form-select-sm swagger-param__input"
                                [attr.aria-label]="param.name"
                                [value]="paramValue(param.name)"
                                (change)="setParamValue(param.name, $event)"
                              >
                                <option value="">-- select {{ param.name }} --</option>
                                @for (opt of param.enumValues; track opt) {
                                  <option [value]="opt">{{ opt }}</option>
                                }
                              </select>
                            } @else {
                              <input
                                type="text"
                                class="form-control form-control-sm swagger-param__input"
                                [attr.aria-label]="param.name"
                                [placeholder]="param.placeholder"
                                [value]="paramValue(param.name)"
                                (input)="setParamValue(param.name, $event)"
                              />
                            }
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }

            @if (tryItOut()) {
              <div class="swagger-execute-bar">
                @if (isMutating()) {
                  <p class="swagger-execute-note">
                    <app-ui-icon name="warning" size="sm" />
                    <span>This {{ method() }} request executes against your live Scan2Borrow session with CSRF protection enabled.</span>
                  </p>
                }
                <div class="swagger-execute-actions">
                  <button
                    type="button"
                    class="swagger-execute-btn"
                    [disabled]="executing()"
                    (click)="executeRequest()"
                  >
                    {{ executing() ? 'Executing...' : 'Execute' }}
                  </button>
                  @if (executionResult()) {
                    <button
                      type="button"
                      class="swagger-clear-btn"
                      (click)="clearResult()"
                    >
                      Clear
                    </button>
                  }
                </div>
              </div>
            }
          </section>

          <section class="swagger-section" aria-label="Request snippets">
            <div class="swagger-section__header">
              <h4>Request snippet</h4>
              <div class="swagger-snippet-tabs">
                <button
                  type="button"
                  class="swagger-snippet-tab"
                  [class.is-active]="snippetTab() === 'curl'"
                  (click)="snippetTab.set('curl')"
                >
                  cURL
                </button>
                <button
                  type="button"
                  class="swagger-snippet-tab"
                  [class.is-active]="snippetTab() === 'fetch'"
                  (click)="snippetTab.set('fetch')"
                >
                  fetch
                </button>
                <button
                  type="button"
                  class="swagger-code-copy-btn"
                  (click)="copySnippet()"
                >
                  <app-ui-icon [name]="copiedSnippet() ? 'check' : 'copy'" size="sm" />
                  <span>{{ copiedSnippet() ? 'Copied' : 'Copy' }}</span>
                </button>
              </div>
            </div>
            <pre class="swagger-code-block"><code>{{ activeSnippet() }}</code></pre>
          </section>

          @if (executionResult(); as res) {
            <section class="swagger-section swagger-live-response" aria-label="Server response">
              <div class="swagger-section__header">
                <h4>Server response</h4>
                <div class="swagger-live-response__stats">
                  <span
                    class="swagger-status-code"
                    [class.swagger-status-code--success]="res.ok"
                    [class.swagger-status-code--client]="!res.ok && res.status >= 400 && res.status < 500"
                    [class.swagger-status-code--server]="res.status === 0 || res.status >= 500"
                  >
                    {{ res.status }} {{ res.statusText }}
                  </span>
                  <span class="swagger-latency-pill">{{ res.durationMs }} ms</span>
                  @if (res.contentType) {
                    <code class="swagger-media-type">{{ res.contentType }}</code>
                  }
                </div>
              </div>

              <div class="swagger-live-url">
                <span class="swagger-live-url__label">Request URL</span>
                <code>{{ res.method }} {{ res.url }}</code>
              </div>

              @if (res.networkError) {
                <div class="swagger-network-error">{{ res.networkError }}</div>
              } @else {
                <div class="swagger-response-body-head">
                  <span>Response body</span>
                  <button
                    type="button"
                    class="swagger-code-copy-btn"
                    (click)="copyResponse()"
                  >
                    <app-ui-icon [name]="copiedResponse() ? 'check' : 'copy'" size="sm" />
                    <span>{{ copiedResponse() ? 'Copied' : 'Copy' }}</span>
                  </button>
                </div>
                <pre class="swagger-code-block swagger-code-block--response"><code>{{ res.formattedBody }}</code></pre>

                @if (res.headers.length > 0) {
                  <details class="swagger-headers-toggle">
                    <summary>Response headers ({{ res.headers.length }})</summary>
                    <div class="swagger-table-wrap">
                      <table class="swagger-table swagger-table--compact">
                        <tbody>
                          @for (header of res.headers; track header.key) {
                            <tr>
                              <th scope="row"><code>{{ header.key }}</code></th>
                              <td>{{ header.value }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </details>
                }
              }
            </section>
          }

          <section class="swagger-section" aria-label="Responses">
            <div class="swagger-section__header">
              <h4>Responses</h4>
            </div>
            <div class="swagger-table-wrap">
              <table class="swagger-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Description</th>
                    <th>Media type</th>
                  </tr>
                </thead>
                <tbody>
                  @for (resp of responses(); track resp.status) {
                    <tr>
                      <td>
                        <span class="swagger-status-code" [class]="'swagger-status-code--' + resp.tone">
                          {{ resp.status }}
                        </span>
                      </td>
                      <td>{{ resp.description }}</td>
                      <td><code class="swagger-media-type">{{ resp.mediaType }}</code></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>
      }
    </article>
  `,
})
export class ApiDocsOperationComponent {
  private readonly apiDocsService = inject(ApiDocsService);

  readonly endpoint = input.required<ApiEndpointItem>();
  readonly expanded = input<boolean>(false);
  readonly serverBaseUrl = input<string>('/scan2borrow');

  readonly toggled = output<void>();

  readonly copiedPath = signal(false);
  readonly copiedSnippet = signal(false);
  readonly copiedResponse = signal(false);
  readonly tryItOut = signal(false);
  readonly executing = signal(false);
  readonly snippetTab = signal<'curl' | 'fetch'>('curl');
  readonly paramValues = signal<Record<string, string>>({});
  readonly executionResult = signal<ApiExecutionResult | null>(null);

  readonly method = computed(() => normalizeMethod(this.endpoint().method));
  readonly isMutating = computed(() => isMutatingMethod(this.method()));
  readonly authMeta = computed(() => classifyAuth(this.endpoint().auth));
  readonly parameters = computed(() => parseParameters(this.endpoint().parameters));
  readonly responses = computed(() => inferResponses(this.endpoint()));

  readonly operationModifierClass = computed(() => `swagger-op--${this.method().toLowerCase()}`);
  readonly methodBadgeClass = computed(() => `swagger-method-badge--${this.method().toLowerCase()}`);
  readonly panelId = computed(() => {
    const clean = this.endpoint().path.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return `op-panel-${this.method().toLowerCase()}-${clean}`;
  });
  readonly activeSnippet = computed(() =>
    this.snippetTab() === 'curl'
      ? buildCurlSnippet(this.endpoint(), this.serverBaseUrl(), this.paramValues())
      : buildFetchSnippet(this.endpoint(), this.serverBaseUrl(), this.paramValues()),
  );

  toggleTryItOut(): void {
    this.tryItOut.update((open) => !open);
  }

  paramValue(name: string): string {
    return this.paramValues()[name] ?? '';
  }

  setParamValue(name: string, event: Event): void {
    const target = event.target as HTMLInputElement | HTMLSelectElement | null;
    const value = target?.value ?? '';
    this.paramValues.update((prev) => ({ ...prev, [name]: value }));
  }

  async executeRequest(): Promise<void> {
    this.executing.set(true);
    try {
      const result = await this.apiDocsService.execute(
        this.endpoint(),
        this.serverBaseUrl(),
        this.paramValues(),
      );
      this.executionResult.set(result);
    } finally {
      this.executing.set(false);
    }
  }

  clearResult(): void {
    this.executionResult.set(null);
  }

  copyPath(event: Event): void {
    event.stopPropagation();
    const path = this.endpoint().path;
    void globalThis.navigator?.clipboard?.writeText?.(path);
    this.copiedPath.set(true);
    setTimeout(() => this.copiedPath.set(false), 1500);
  }

  copySnippet(): void {
    void globalThis.navigator?.clipboard?.writeText?.(this.activeSnippet());
    this.copiedSnippet.set(true);
    setTimeout(() => this.copiedSnippet.set(false), 1500);
  }

  copyResponse(): void {
    const body = this.executionResult()?.formattedBody ?? '';
    if (!body) return;
    void globalThis.navigator?.clipboard?.writeText?.(body);
    this.copiedResponse.set(true);
    setTimeout(() => this.copiedResponse.set(false), 1500);
  }
}
