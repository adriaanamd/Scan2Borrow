import { Component, computed, HostListener, input, output, signal } from '@angular/core';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';

@Component({
  selector: 'app-api-docs-authorize-modal',
  imports: [UiIconComponent],
  template: `
    @if (open()) {
      <div
        class="swagger-modal-backdrop"
        role="presentation"
        (click)="closed.emit()"
      >
        <section
          class="swagger-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="swagger-auth-modal-title"
          (click)="$event.stopPropagation()"
        >
          <header class="swagger-modal__header">
            <div>
              <h3 id="swagger-auth-modal-title">Available authorizations</h3>
              <p>Active browser session credentials sent with Try it out requests.</p>
            </div>
            <button
              type="button"
              class="swagger-modal__close"
              aria-label="Close authorizations modal"
              (click)="closed.emit()"
            >
              <app-ui-icon name="close" size="sm" />
            </button>
          </header>

          <div class="swagger-modal__body">
            <article class="swagger-auth-scheme">
              <div class="swagger-auth-scheme__head">
                <div>
                  <h4>SessionCookieAuth <code>(apiKey, in: cookie)</code></h4>
                  <p>Authenticated PHP session cookie (<code>PHPSESSID</code>) managed by the browser.</p>
                </div>
                <span class="swagger-status-pill" [class.is-ok]="authenticated()">
                  {{ authenticated() ? 'Authorized' : 'Signed out' }}
                </span>
              </div>
              <dl class="swagger-auth-dl">
                <div>
                  <dt>Identity</dt>
                  <dd>{{ userName() || 'Anonymous' }}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd><code>{{ role() || 'none' }}</code></dd>
                </div>
                <div>
                  <dt>Access profile</dt>
                  <dd><code>{{ accessProfile() || 'default' }}</code></dd>
                </div>
              </dl>
            </article>

            <article class="swagger-auth-scheme">
              <div class="swagger-auth-scheme__head">
                <div>
                  <h4>CsrfToken <code>(form-field: csrf)</code></h4>
                  <p>Anti-CSRF token automatically attached to mutating POST requests from this explorer.</p>
                </div>
                <span class="swagger-status-pill" [class.is-ok]="!!csrfToken()">
                  {{ csrfToken() ? 'Ready' : 'Not loaded' }}
                </span>
              </div>
              <div class="swagger-csrf-row">
                <code class="swagger-csrf-value">{{ displayCsrf() }}</code>
                @if (csrfToken()) {
                  <div class="swagger-csrf-actions">
                    <button
                      type="button"
                      class="swagger-code-copy-btn"
                      (click)="revealCsrf.set(!revealCsrf())"
                    >
                      <app-ui-icon [name]="revealCsrf() ? 'eye-off' : 'eye'" size="sm" />
                      <span>{{ revealCsrf() ? 'Hide' : 'Reveal' }}</span>
                    </button>
                    <button
                      type="button"
                      class="swagger-code-copy-btn"
                      (click)="copyCsrf()"
                    >
                      <app-ui-icon [name]="copiedCsrf() ? 'check' : 'copy'" size="sm" />
                      <span>{{ copiedCsrf() ? 'Copied' : 'Copy' }}</span>
                    </button>
                  </div>
                }
              </div>
            </article>
          </div>

          <footer class="swagger-modal__footer">
            <button type="button" class="btn btn-sm btn-primary" (click)="closed.emit()">
              Done
            </button>
          </footer>
        </section>
      </div>
    }
  `,
})
export class ApiDocsAuthorizeModalComponent {
  readonly open = input<boolean>(false);
  readonly authenticated = input<boolean>(false);
  readonly userName = input<string>('');
  readonly role = input<string>('');
  readonly accessProfile = input<string>('');
  readonly csrfToken = input<string>('');

  readonly closed = output<void>();

  readonly revealCsrf = signal(false);
  readonly copiedCsrf = signal(false);

  readonly displayCsrf = computed(() => {
    const token = this.csrfToken();
    if (!token) return 'No CSRF token present in meta[name="csrf"]';
    if (this.revealCsrf()) return token;
    return `${token.slice(0, 6)}${'•'.repeat(Math.max(8, Math.min(20, token.length - 6)))}`;
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  copyCsrf(): void {
    const token = this.csrfToken();
    if (!token) return;
    void globalThis.navigator?.clipboard?.writeText?.(token);
    this.copiedCsrf.set(true);
    setTimeout(() => this.copiedCsrf.set(false), 1500);
  }
}
