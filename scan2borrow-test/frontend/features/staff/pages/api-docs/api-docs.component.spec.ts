import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ApiDocsCatalogPayload } from '@app/features/staff/models/api-docs.models';
import { ApiDocsComponent } from '@app/features/staff/pages/api-docs/api-docs.component';
import { ApiDocsService } from '@app/features/staff/services/staff-admin.services';

const SAMPLE_CATALOG: ApiDocsCatalogPayload = {
  openapi: '3.0.3',
  title: 'Scan2Borrow API',
  endpoints: [
    {
      method: 'GET',
      path: '/api/auth/session',
      tag: 'Authentication',
      summary: 'Read the current session',
      description: 'Returns the signed-in borrower, guest, or staff session.',
      auth: 'Authenticated session',
      parameters: [],
      response: 'JSON session identity.',
    },
    {
      method: 'POST',
      path: '/api/preferences/theme',
      tag: 'Preferences',
      summary: 'Update the saved theme preference',
      description: 'Persists light or dark mode in the database.',
      auth: 'Authenticated session',
      parameters: ['Body: theme=light|dark, csrf'],
      response: 'JSON confirmation and saved theme.',
    },
    {
      method: 'GET',
      path: '/api/books',
      tag: 'Books',
      summary: 'List the staff book inventory',
      description: 'Returns inventory records for staff inventory management.',
      auth: 'Admin or librarian',
      parameters: ['Query: search, status'],
      response: 'JSON inventory list.',
    },
    {
      method: 'GET',
      path: '/api/staff/book-report',
      tag: 'Staff',
      summary: 'Read a book circulation report',
      description: 'Returns circulation metrics for a catalog title.',
      auth: 'Admin or librarian',
      parameters: ['Query: title_id'],
      response: 'JSON title-level circulation report.',
    },
    {
      method: 'POST',
      path: '/api/auth/borrower/login',
      tag: 'Authentication',
      summary: 'Sign in a borrower by barcode',
      description: 'Authenticates a student or teacher using an ID barcode.',
      auth: 'Public',
      parameters: ['Body: barcode'],
      response: 'JSON authentication result.',
    },
  ],
};

describe('ApiDocsComponent', () => {
  function setup(overrides: Partial<{ load: ReturnType<typeof vi.fn>; execute: ReturnType<typeof vi.fn> }> = {}) {
    const apiDocsMock = {
      load: overrides.load ?? vi.fn().mockResolvedValue({ ok: true, data: SAMPLE_CATALOG }),
      execute:
        overrides.execute ??
        vi.fn().mockResolvedValue({
          method: 'GET',
          url: '/scan2borrow/api/books?search=clean',
          status: 200,
          statusText: 'OK',
          durationMs: 18,
          contentType: 'application/json',
          headers: [{ key: 'content-type', value: 'application/json' }],
          body: '{"ok":true,"data":[]}',
          formattedBody: '{\n  "ok": true,\n  "data": []\n}',
          isJson: true,
          ok: true,
        }),
      csrfToken: vi.fn(() => 'abc1234567890xyz'),
    };

    TestBed.configureTestingModule({
      imports: [ApiDocsComponent],
      providers: [
        provideRouter([]),
        { provide: ApiDocsService, useValue: apiDocsMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn(), csrf: () => 'abc1234567890xyz' } },
        {
          provide: SessionService,
          useValue: {
            identity: () => ({ role: 'admin', name: 'Admin User', access_profile: 'system_admin' }),
          },
        },
      ],
    });

    return { apiDocsMock };
  }

  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
  }

  it('loads the live OpenAPI catalog and renders Swagger hero, stats, tags, and grouped operations', async () => {
    const { apiDocsMock } = setup();
    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await flush();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(apiDocsMock.load).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Scan2Borrow API');
    expect(el.textContent).toContain('OAS 3.0.3');
    expect(el.textContent).toContain('/api/auth/session');
    expect(el.textContent).toContain('/api/books');
    expect(el.textContent).toContain('/api/staff/book-report');
    expect(el.textContent).toContain('5 of 5 operations');
  });

  it('filters operations by search text, HTTP method, auth level, and tag', async () => {
    setup();
    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await flush();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const postPill = Array.from(el.querySelectorAll('.swagger-filter-pill')).find(
      (btn) => btn.textContent?.trim() === 'POST',
    ) as HTMLButtonElement;
    postPill.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('2 of 5 operations');

    const authSelect = el.querySelector('.swagger-auth-filter') as HTMLSelectElement;
    authSelect.value = 'public';
    authSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(el.textContent).toContain('1 of 5 operations');
    expect(el.textContent).toContain('/api/auth/borrower/login');

    const resetBtn = Array.from(el.querySelectorAll('.swagger-link-btn')).find(
      (btn) => btn.textContent?.includes('Reset filters'),
    ) as HTMLButtonElement;
    resetBtn.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('5 of 5 operations');

    const booksTag = Array.from(el.querySelectorAll('.api-docs-tag')).find((btn) =>
      btn.textContent?.includes('Books'),
    ) as HTMLButtonElement;
    booksTag.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('1 of 5 operations');
    expect(el.textContent).toContain('/api/books');

    const search = el.querySelector('#api-docs-search') as HTMLInputElement;
    search.value = 'nonexistent-route';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.textContent).toContain('No matching operations');
  });

  it('expands an operation, switches snippets, runs Try it out, and displays the live response', async () => {
    const { apiDocsMock } = setup();
    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await flush();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const booksOpToggle = el.querySelector(
      '[data-path="/api/books"] .swagger-op__toggle',
    ) as HTMLButtonElement;
    booksOpToggle.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Parameters');
    expect(el.textContent).toContain('Responses');
    expect(el.textContent).toContain('curl -X GET');

    const fetchTab = Array.from(el.querySelectorAll('.swagger-snippet-tab')).find(
      (btn) => btn.textContent?.trim() === 'fetch',
    ) as HTMLButtonElement;
    fetchTab.click();
    fixture.detectChanges();
    expect(el.textContent).toContain("await fetch('/scan2borrow/api/books'");

    const tryBtn = el.querySelector('.swagger-try-btn') as HTMLButtonElement;
    tryBtn.click();
    fixture.detectChanges();

    const searchParam = el.querySelector('input[aria-label="search"]') as HTMLInputElement;
    searchParam.value = 'clean';
    searchParam.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const executeBtn = el.querySelector('.swagger-execute-btn') as HTMLButtonElement;
    executeBtn.click();
    await flush();
    fixture.detectChanges();

    expect(apiDocsMock.execute).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', path: '/api/books' }),
      '/scan2borrow',
      { search: 'clean' },
    );
    expect(el.textContent).toContain('200 OK');
    expect(el.textContent).toContain('18 ms');
    expect(el.textContent).toContain('"ok": true');
  });

  it('opens the Authorize modal and expands schema cards', async () => {
    setup();
    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await flush();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const authBtn = el.querySelector('.swagger-btn--authorize') as HTMLButtonElement;
    authBtn.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Available authorizations');
    expect(el.textContent).toContain('Admin User');
    expect(el.textContent).toContain('SessionCookieAuth');
    expect(el.textContent).toContain('CsrfToken');

    const closeBtn = el.querySelector('.swagger-modal__close') as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('.swagger-modal')).toBeNull();

    const schemaToggle = el.querySelector('.swagger-model-card__toggle') as HTMLButtonElement;
    schemaToggle.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Example JSON');
    expect(el.textContent).toContain('ApiEnvelopeResponse');
  });

  it('shows an error state and supports retrying when the catalog fails to load', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Administrator access required.'))
      .mockResolvedValueOnce({ ok: true, data: SAMPLE_CATALOG });
    setup({ load });

    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await flush();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Unable to load API documentation');
    expect(el.textContent).toContain('Administrator access required.');

    const retryBtn = Array.from(el.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Retry',
    ) as HTMLButtonElement;
    retryBtn.click();
    await flush();
    fixture.detectChanges();

    expect(load).toHaveBeenCalledTimes(2);
    expect(el.textContent).toContain('5 of 5 operations');
  });
});
