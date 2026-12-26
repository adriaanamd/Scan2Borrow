import {
  buildCurlSnippet,
  buildFetchSnippet,
  buildOpenApiDocument,
  classifyAuth,
  formatResponseBody,
  groupEndpointsByTag,
  inferResponses,
  parseParameters,
  resolveRequestUrl,
} from '@app/features/staff/pages/api-docs/api-docs.utils';
import { ApiEndpointItem } from '@app/features/staff/models/api-docs.models';

describe('api-docs utilities', () => {
  it('parses query and body parameters including enums, arrays, alternatives, and csrf', () => {
    const query = parseParameters(['Query: title_id or batch_token, floor']);
    expect(query).toHaveLength(3);
    expect(query[0]).toMatchObject({ name: 'title_id', in: 'query', type: 'integer' });
    expect(query[1]).toMatchObject({ name: 'batch_token', in: 'query' });
    expect(query[2]).toMatchObject({ name: 'floor', in: 'query' });

    const body = parseParameters(['Body: theme=light|dark, book_barcodes[], csrf']);
    expect(body).toHaveLength(3);
    expect(body[0]).toMatchObject({
      name: 'theme',
      in: 'body',
      enumValues: ['light', 'dark'],
    });
    expect(body[1]).toMatchObject({
      name: 'book_barcodes',
      in: 'body',
      isArray: true,
      type: 'string[]',
    });
    expect(body[2]).toMatchObject({
      name: 'csrf',
      in: 'body',
      isCsrf: true,
      required: true,
    });
  });

  it('classifies auth levels accurately', () => {
    expect(classifyAuth('Public')).toMatchObject({ level: 'public', locked: false });
    expect(classifyAuth('Admin only')).toMatchObject({ level: 'admin', locked: true });
    expect(classifyAuth('Admin or librarian')).toMatchObject({ level: 'staff', locked: true });
    expect(classifyAuth('Student or teacher')).toMatchObject({ level: 'borrower', locked: true });
    expect(classifyAuth('Guest session')).toMatchObject({ level: 'guest', locked: true });
    expect(classifyAuth('Authenticated session')).toMatchObject({ level: 'session', locked: true });
  });

  it('infers Swagger responses for JSON, CSV export, redirect, and mutating endpoints', () => {
    const csvResp = inferResponses({
      method: 'GET',
      path: '/api/staff/reports/export',
      tag: 'Staff',
      summary: 'Export report',
      description: 'Downloads CSV.',
      auth: 'Admin or librarian',
      parameters: [],
      response: 'CSV report download.',
    });
    expect(csvResp.map((r) => r.status)).toEqual(['200', '401', '403']);
    expect(csvResp[0].mediaType).toBe('text/csv');

    const postResp = inferResponses({
      method: 'POST',
      path: '/api/admin/staff-action',
      tag: 'Admin',
      summary: 'Manage staff',
      description: 'Updates staff.',
      auth: 'Admin only',
      parameters: ['Body: action, user_id, csrf'],
      response: 'JSON result.',
    });
    expect(postResp.map((r) => r.status)).toEqual(['200', '401', '403', '422']);

    const redirectResp = inferResponses({
      method: 'GET',
      path: '/logout',
      tag: 'Authentication',
      summary: 'Legacy logout',
      description: 'Redirects to login.',
      auth: 'Authenticated session',
      parameters: [],
      response: 'HTTP redirect to login.',
    });
    expect(redirectResp[0].status).toBe('302');
  });

  it('builds request URLs, cURL/fetch snippets, and formats JSON payloads', () => {
    const ep: ApiEndpointItem = {
      method: 'POST',
      path: '/api/preferences/theme',
      tag: 'Preferences',
      summary: 'Update theme',
      description: 'Saves light or dark theme.',
      auth: 'Authenticated session',
      parameters: ['Body: theme=light|dark, csrf'],
      response: 'JSON confirmation.',
    };

    expect(resolveRequestUrl('/scan2borrow', '/api/books')).toBe('/scan2borrow/api/books');
    expect(resolveRequestUrl('http://localhost/scan2borrow', '/scan2borrow/api/books')).toBe(
      'http://localhost/scan2borrow/api/books',
    );

    const curl = buildCurlSnippet(ep, '/scan2borrow', { theme: 'dark' });
    expect(curl).toContain('curl -X POST');
    expect(curl).toContain('/scan2borrow/api/preferences/theme');
    expect(curl).toContain('theme=dark');
    expect(curl).toContain('csrf=<CSRF_TOKEN>');

    const fetchCode = buildFetchSnippet(ep, '/scan2borrow', { theme: 'dark' });
    expect(fetchCode).toContain("fetch('/scan2borrow/api/preferences/theme'");
    expect(fetchCode).toContain("['theme', 'dark']");

    const pretty = formatResponseBody('{"ok":true}', 'application/json');
    expect(pretty.isJson).toBe(true);
    expect(pretty.formatted).toContain('\n  "ok": true\n');
  });

  it('groups endpoints by tag and exports an OpenAPI 3.0.3 document', () => {
    const endpoints: ApiEndpointItem[] = [
      {
        method: 'GET',
        path: '/api/books',
        tag: 'Books',
        summary: 'List books',
        description: 'Returns books.',
        auth: 'Admin or librarian',
        parameters: ['Query: search'],
        response: 'JSON books.',
      },
      {
        method: 'GET',
        path: '/api/auth/session',
        tag: 'Authentication',
        summary: 'Session',
        description: 'Returns session.',
        auth: 'Authenticated session',
        parameters: [],
        response: 'JSON session.',
      },
    ];

    const groups = groupEndpointsByTag(endpoints);
    expect(groups.map((g) => g.tag)).toEqual(['Books', 'Authentication']);

    const doc = buildOpenApiDocument(
      { openapi: '3.0.3', title: 'Scan2Borrow API', endpoints },
      '/scan2borrow',
    );
    expect(doc['openapi']).toBe('3.0.3');
    expect((doc['info'] as Record<string, unknown>)['title']).toBe('Scan2Borrow API');
    expect(Object.keys(doc['paths'] as Record<string, unknown>)).toEqual([
      '/api/books',
      '/api/auth/session',
    ]);
  });
});
