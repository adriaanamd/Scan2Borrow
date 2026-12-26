import { Component, computed, input, output, signal } from '@angular/core';
import { ApiEndpointItem } from '../../models/api-docs.models';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import {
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
              @if (parameters().length > 0) {
                <span class="swagger-section__count">{{ parameters().length }} field{{ parameters().length === 1 ? '' : 's' }}</span>
              }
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
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>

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
  readonly endpoint = input.required<ApiEndpointItem>();
  readonly expanded = input<boolean>(false);
  readonly serverBaseUrl = input<string>('/scan2borrow');

  readonly toggled = output<void>();

  readonly copiedPath = signal(false);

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

  copyPath(event: Event): void {
    event.stopPropagation();
    const path = this.endpoint().path;
    void globalThis.navigator?.clipboard?.writeText?.(path);
    this.copiedPath.set(true);
    setTimeout(() => this.copiedPath.set(false), 1500);
  }
}
