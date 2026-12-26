import { Component, signal } from '@angular/core';
import { ApiSchemaDoc } from '../../models/api-docs.models';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { API_SCHEMA_DOCS } from './api-docs.utils';

@Component({
  selector: 'app-api-docs-models',
  imports: [UiIconComponent],
  template: `
    <section class="swagger-models" id="api-docs-schemas" aria-label="Schemas">
      <div class="swagger-models__header">
        <div>
          <h3>Schemas</h3>
          <p>Core request, response, and catalog payload shapes used across Scan2Borrow endpoints.</p>
        </div>
        <span class="swagger-section__count">{{ schemas.length }} models</span>
      </div>

      <div class="swagger-models__list">
        @for (schema of schemas; track schema.name) {
          <article class="swagger-model-card" [class.is-open]="isOpen(schema.name)">
            <button
              type="button"
              class="swagger-model-card__toggle"
              [attr.aria-expanded]="isOpen(schema.name)"
              (click)="toggle(schema.name)"
            >
              <span class="swagger-model-card__name">{{ schema.name }}</span>
              <span class="swagger-model-card__type">{{ schema.type }}</span>
              <span class="swagger-model-card__desc">{{ schema.description }}</span>
              <span class="swagger-op__chevron" aria-hidden="true">{{ isOpen(schema.name) ? '▾' : '▸' }}</span>
            </button>

            @if (isOpen(schema.name)) {
              <div class="swagger-model-card__body">
                <div class="swagger-table-wrap">
                  <table class="swagger-table swagger-table--compact">
                    <thead>
                      <tr>
                        <th>Property</th>
                        <th>Type</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (prop of schema.properties; track prop.name) {
                        <tr>
                          <td>
                            <code>{{ prop.name }}</code>
                            @if (prop.required) {
                              <span class="swagger-param__required">*</span>
                            }
                          </td>
                          <td><span class="swagger-param__type">{{ prop.type }}</span></td>
                          <td>{{ prop.description }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <div class="swagger-model-example">
                  <div class="swagger-response-body-head">
                    <span>Example JSON</span>
                    <button
                      type="button"
                      class="swagger-code-copy-btn"
                      (click)="copyExample(schema)"
                    >
                      <app-ui-icon [name]="copiedName() === schema.name ? 'check' : 'copy'" size="sm" />
                      <span>{{ copiedName() === schema.name ? 'Copied' : 'Copy' }}</span>
                    </button>
                  </div>
                  <pre class="swagger-code-block"><code>{{ formatExample(schema) }}</code></pre>
                </div>
              </div>
            }
          </article>
        }
      </div>
    </section>
  `,
})
export class ApiDocsModelsComponent {
  readonly schemas: ApiSchemaDoc[] = API_SCHEMA_DOCS;
  readonly openNames = signal<Set<string>>(new Set());
  readonly copiedName = signal<string>('');

  isOpen(name: string): boolean {
    return this.openNames().has(name);
  }

  toggle(name: string): void {
    this.openNames.update((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  formatExample(schema: ApiSchemaDoc): string {
    return JSON.stringify(schema.example, null, 2);
  }

  copyExample(schema: ApiSchemaDoc): void {
    void globalThis.navigator?.clipboard?.writeText?.(this.formatExample(schema));
    this.copiedName.set(schema.name);
    setTimeout(() => {
      if (this.copiedName() === schema.name) this.copiedName.set('');
    }, 1500);
  }
}
