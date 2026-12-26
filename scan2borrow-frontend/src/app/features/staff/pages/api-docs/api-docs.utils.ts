import {
  ApiAuthMeta,
  ApiDocsCatalogPayload,
  ApiEndpointGroup,
  ApiEndpointItem,
  ApiResponseDoc,
  ApiSchemaDoc,
  ApiServerOption,
  HttpMethod,
  ParameterLocation,
  ParsedApiParameter,
} from '../../models/api-docs.models';

export const API_METHOD_ORDER: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const API_SCHEMA_DOCS: ApiSchemaDoc[] = [
  {
    name: 'ApiEnvelopeResponse',
    type: 'object',
    description: 'Standard success JSON envelope returned by Scan2Borrow API endpoints.',
    properties: [
      { name: 'ok', type: 'boolean', required: true, description: 'Indicates whether the request succeeded.' },
      { name: 'data', type: 'object | array', description: 'Endpoint-specific payload.' },
      { name: 'message', type: 'string', description: 'Optional human-readable confirmation message.' },
    ],
    example: {
      ok: true,
      data: { status: 'ready' },
      message: 'Operation completed successfully.',
    },
  },
  {
    name: 'ApiErrorResponse',
    type: 'object',
    description: 'Standard error JSON envelope returned on 4xx and 5xx responses.',
    properties: [
      { name: 'ok', type: 'boolean', required: true, description: 'Always false for failed requests.' },
      { name: 'errors', type: 'string[]', required: true, description: 'Ordered list of validation or authorization messages.' },
      { name: 'message', type: 'string', description: 'Optional summary error message.' },
    ],
    example: {
      ok: false,
      errors: ['Administrator access required.'],
    },
  },
  {
    name: 'ApiDocsCatalog',
    type: 'object',
    description: 'OpenAPI-style endpoint catalog returned by GET /api/admin/api-docs.',
    properties: [
      { name: 'openapi', type: 'string', required: true, description: 'OpenAPI specification version (3.0.3).' },
      { name: 'title', type: 'string', required: true, description: 'Display title for the API documentation.' },
      { name: 'endpoints', type: 'ApiEndpoint[]', required: true, description: 'Complete list of documented HTTP operations.' },
    ],
    example: {
      openapi: '3.0.3',
      title: 'Scan2Borrow API',
      endpoints: [],
    },
  },
  {
    name: 'ApiEndpoint',
    type: 'object',
    description: 'Single documented HTTP operation inside the Scan2Borrow catalog.',
    properties: [
      { name: 'method', type: 'string', required: true, description: 'HTTP verb (GET, POST, PUT, PATCH, DELETE).' },
      { name: 'path', type: 'string', required: true, description: 'Canonical backend route path.' },
      { name: 'tag', type: 'string', required: true, description: 'Functional group name used for navigation.' },
      { name: 'summary', type: 'string', required: true, description: 'Short one-line operation label.' },
      { name: 'description', type: 'string', required: true, description: 'Detailed behavior and business rules.' },
      { name: 'auth', type: 'string', required: true, description: 'Required session or role access policy.' },
      { name: 'parameters', type: 'string[]', required: true, description: 'Query or form-body parameter descriptors.' },
      { name: 'response', type: 'string', required: true, description: 'Summary of the primary response payload.' },
    ],
    example: {
      method: 'GET',
      path: '/api/books',
      tag: 'Books',
      summary: 'List the staff book inventory',
      description: 'Returns inventory records for staff inventory management.',
      auth: 'Admin or librarian',
      parameters: ['Query: search, status, category, floor'],
      response: 'JSON inventory list and filter metadata.',
    },
  },
  {
    name: 'SessionIdentity',
    type: 'object',
    description: 'Authenticated identity returned by GET /api/auth/session.',
    properties: [
      { name: 'id', type: 'integer', required: true, description: 'Account or visitor primary key.' },
      { name: 'role', type: 'string', required: true, description: 'One of admin, librarian, teacher, student, or guest.' },
      { name: 'name', type: 'string', description: 'Display name of the signed-in user.' },
      { name: 'access_profile', type: 'string', description: 'Staff access profile (system_admin or library_aide).' },
      { name: 'theme_preference', type: 'string', description: 'Saved light or dark theme preference.' },
      { name: 'csrf', type: 'string', description: 'Session CSRF token required for state-changing POST requests.' },
    ],
    example: {
      id: 1,
      role: 'admin',
      name: 'System Administrator',
      access_profile: 'system_admin',
      theme_preference: 'light',
      csrf: '••••••••••••',
    },
  },
];

export function normalizeMethod(method: string): HttpMethod {
  const upper = String(method || 'GET').trim().toUpperCase();
  if (upper === 'POST' || upper === 'PUT' || upper === 'PATCH' || upper === 'DELETE') {
    return upper;
  }
  return 'GET';
}

export function isMutatingMethod(method: string): boolean {
  return normalizeMethod(method) !== 'GET';
}

export function slugifyTag(tag: string): string {
  return String(tag || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function endpointKey(endpoint: Pick<ApiEndpointItem, 'method' | 'path'>): string {
  return `${normalizeMethod(endpoint.method)}:${endpoint.path}`;
}

export function withScan2BorrowPrefix(path: string): string {
  const clean = String(path || '').trim();
  if (!clean) return '/scan2borrow';
  if (clean.startsWith('/scan2borrow/') || clean === '/scan2borrow') return clean;
  return `/scan2borrow${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export function defaultServerOptions(): ApiServerOption[] {
  const origin =
    typeof globalThis !== 'undefined' && globalThis.location?.origin
      ? globalThis.location.origin
      : 'http://localhost';
  const options: ApiServerOption[] = [
    {
      label: `${origin}/scan2borrow`,
      url: '/scan2borrow',
      description: 'Current origin (same-origin session cookies)',
    },
  ];
  if (origin !== 'http://localhost') {
    options.push({
      label: 'http://localhost/scan2borrow',
      url: 'http://localhost/scan2borrow',
      description: 'Local Apache development host',
    });
  }
  return options;
}

export function resolveRequestUrl(serverBaseUrl: string, path: string): string {
  const cleanPath = String(path || '').trim();
  const base = String(serverBaseUrl || '/scan2borrow').replace(/\/+$/, '');
  if (cleanPath.startsWith('/scan2borrow/')) {
    return `${base}${cleanPath.slice('/scan2borrow'.length)}`;
  }
  return `${base}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
}

export function classifyAuth(auth: string): ApiAuthMeta {
  const raw = String(auth || '').trim();
  const lower = raw.toLowerCase();

  if (lower.includes('admin only')) {
    return { level: 'admin', label: raw, shortLabel: 'Admin only', locked: true, requiresCsrf: true };
  }
  if (lower.includes('admin or librarian') || lower.includes('staff')) {
    return { level: 'staff', label: raw, shortLabel: 'Staff', locked: true, requiresCsrf: true };
  }
  if (lower.includes('guest')) {
    return {
      level: 'guest',
      label: raw,
      shortLabel: lower.includes('registration') ? 'Guest Reg' : 'Guest',
      locked: true,
      requiresCsrf: true,
    };
  }
  if (lower.includes('student') || lower.includes('teacher') || lower.includes('borrower')) {
    let shortLabel = 'Borrower';
    if (lower.includes('student only')) shortLabel = 'Student';
    else if (lower.includes('teacher only')) shortLabel = 'Teacher';
    return { level: 'borrower', label: raw, shortLabel, locked: true, requiresCsrf: true };
  }
  if (lower === 'public' || lower.startsWith('public ')) {
    return { level: 'public', label: raw || 'Public', shortLabel: 'Public', locked: false, requiresCsrf: false };
  }
  return {
    level: 'session',
    label: raw || 'Authenticated session',
    shortLabel: lower.includes('registration') ? 'Reg Session' : 'Session',
    locked: true,
    requiresCsrf: true,
  };
}

function splitParamTokens(segment: string): string[] {
  return segment
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function inferParamType(name: string, enumValues?: string[], isArray?: boolean): string {
  if (enumValues?.length) return `enum (${enumValues.join(' | ')})`;
  if (isArray) return 'string[]';
  const lower = name.toLowerCase();
  if (lower.endsWith('_id') || lower === 'id') return 'integer';
  if (lower.includes('date') || lower === 'from' || lower === 'to') return 'string (date)';
  if (lower.includes('photo')) return 'string (base64 / file)';
  if (lower === 'csrf') return 'string (csrf-token)';
  return 'string';
}

function placeholderForParam(name: string, enumValues?: string[], isArray?: boolean): string {
  if (enumValues?.length) return enumValues[0];
  if (isArray) return 'val1, val2';
  const lower = name.toLowerCase();
  if (lower === 'from' || lower === 'to' || lower.includes('date')) return '2026-12-26';
  if (lower === 'id' || lower.endsWith('_id')) return '1';
  if (lower.includes('barcode')) return 'S2B-0001';
  if (lower === 'csrf') return 'Injected automatically from session';
  return `Enter ${name}`;
}

export function parseParameters(rawParameters: string[] = []): ParsedApiParameter[] {
  const results: ParsedApiParameter[] = [];

  for (const raw of rawParameters) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;

    let location: ParameterLocation = 'query';
    let remainder = trimmed;

    if (/^body:\s*/i.test(trimmed)) {
      location = 'body';
      remainder = trimmed.replace(/^body:\s*/i, '');
    } else if (/^query:\s*/i.test(trimmed)) {
      location = 'query';
      remainder = trimmed.replace(/^query:\s*/i, '');
    } else if (/^header:\s*/i.test(trimmed)) {
      location = 'header';
      remainder = trimmed.replace(/^header:\s*/i, '');
    }

    const tokens = splitParamTokens(remainder);
    for (const token of tokens) {
      if (/\s+or\s+/i.test(token)) {
        const alternatives = token.split(/\s+or\s+/i).map((v) => v.trim()).filter(Boolean);
        alternatives.forEach((alt) => {
          const isArray = alt.endsWith('[]');
          const cleanName = alt.replace(/\[\]$/, '');
          results.push({
            name: cleanName,
            in: location,
            type: inferParamType(cleanName, undefined, isArray),
            required: false,
            description: `Alternative parameter (provide ${alternatives.join(' or ')}).`,
            isArray,
            placeholder: placeholderForParam(cleanName, undefined, isArray),
          });
        });
        continue;
      }

      const eqIndex = token.indexOf('=');
      let namePart = token;
      let enumValues: string[] | undefined;

      if (eqIndex > 0) {
        namePart = token.slice(0, eqIndex).trim();
        const rhs = token.slice(eqIndex + 1).trim();
        if (rhs) {
          enumValues = rhs.split('|').map((v) => v.trim()).filter(Boolean);
        }
      }

      const isArray = namePart.endsWith('[]');
      const cleanName = namePart.replace(/\[\]$/, '');
      const isCsrf = cleanName.toLowerCase() === 'csrf';
      const isDescriptiveGroup = cleanName.includes(' ');

      results.push({
        name: cleanName,
        in: location,
        type: isDescriptiveGroup ? 'object (fields)' : inferParamType(cleanName, enumValues, isArray),
        required: isCsrf || (enumValues?.length === 1),
        description: isCsrf
          ? 'Session CSRF protection token (attached automatically when executing from this page).'
          : enumValues?.length
            ? `Allowed value${enumValues.length > 1 ? 's' : ''}: ${enumValues.join(', ')}.`
            : isArray
              ? 'Comma-separated list of values sent as form array entries.'
              : isDescriptiveGroup
                ? `Form fields representing ${cleanName}.`
                : location === 'query'
                  ? `Optional URL query parameter "${cleanName}".`
                  : `Form-encoded request body field "${cleanName}".`,
        enumValues,
        isArray,
        isCsrf,
        placeholder: placeholderForParam(cleanName, enumValues, isArray),
      });
    }
  }

  return results;
}

export function inferResponses(endpoint: ApiEndpointItem): ApiResponseDoc[] {
  const pathLower = endpoint.path.toLowerCase();
  const auth = classifyAuth(endpoint.auth);
  const isCsv = pathLower.includes('/export');
  const isRedirect = pathLower === '/logout' || endpoint.response.toLowerCase().includes('redirect');
  const mediaType = isCsv ? 'text/csv' : isRedirect && endpoint.method === 'GET' ? 'text/html' : 'application/json';

  const rows: ApiResponseDoc[] = [
    {
      status: isRedirect && endpoint.method === 'GET' ? '302' : '200',
      description: endpoint.response || 'Successful response.',
      mediaType,
      tone: isRedirect && endpoint.method === 'GET' ? 'redirect' : 'success',
    },
  ];

  if (auth.locked) {
    rows.push({
      status: '401',
      description: 'Authentication required — no active session cookie was sent.',
      mediaType: 'application/json',
      tone: 'client',
    });
  }

  if (auth.level === 'admin' || auth.level === 'staff' || auth.level === 'borrower' || auth.level === 'guest') {
    rows.push({
      status: '403',
      description: `Forbidden — requires ${auth.label}.`,
      mediaType: 'application/json',
      tone: 'client',
    });
  }

  if (isMutatingMethod(endpoint.method)) {
    rows.push({
      status: '422',
      description: 'Validation failed or CSRF token missing/invalid.',
      mediaType: 'application/json',
      tone: 'client',
    });
  }

  return rows;
}

export function groupEndpointsByTag(endpoints: ApiEndpointItem[]): ApiEndpointGroup[] {
  const map = new Map<string, ApiEndpointItem[]>();
  for (const endpoint of endpoints) {
    const tag = endpoint.tag || 'General';
    if (!map.has(tag)) map.set(tag, []);
    map.get(tag)!.push(endpoint);
  }
  return Array.from(map.entries()).map(([tag, items]) => ({
    tag,
    slug: slugifyTag(tag),
    endpoints: items,
  }));
}

export function buildQueryString(
  parameters: ParsedApiParameter[],
  values: Record<string, string>,
): string {
  const query = new URLSearchParams();
  for (const param of parameters) {
    if (param.in !== 'query') continue;
    const raw = (values[param.name] ?? '').trim();
    if (!raw) continue;
    query.set(param.name, raw);
  }
  return query.toString();
}

export function buildFormBodyEntries(
  parameters: ParsedApiParameter[],
  values: Record<string, string>,
  csrfToken = '',
): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  let hasCsrf = false;

  for (const param of parameters) {
    if (param.in !== 'body') continue;
    if (param.isCsrf) {
      hasCsrf = true;
      if (csrfToken) entries.push([param.name, csrfToken]);
      continue;
    }
    const raw = (values[param.name] ?? '').trim();
    if (!raw) continue;
    if (param.isArray) {
      raw
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((item) => entries.push([`${param.name}[]`, item]));
    } else {
      entries.push([param.name, raw]);
    }
  }

  if (!hasCsrf && csrfToken) {
    entries.push(['csrf', csrfToken]);
  }

  return entries;
}

export function buildCurlSnippet(
  endpoint: ApiEndpointItem,
  serverBaseUrl: string,
  values: Record<string, string> = {},
): string {
  const method = normalizeMethod(endpoint.method);
  const params = parseParameters(endpoint.parameters);
  const basePath = resolveRequestUrl(serverBaseUrl, endpoint.path);
  const absoluteUrl = basePath.startsWith('http')
    ? basePath
    : `${typeof globalThis !== 'undefined' && globalThis.location?.origin ? globalThis.location.origin : 'http://localhost'}${basePath}`;
  const qs = buildQueryString(params, values);
  const fullUrl = qs ? `${absoluteUrl}?${qs}` : absoluteUrl;

  const lines = [`curl -X ${method} "${fullUrl}"`, '  -H "Accept: application/json"'];
  if (classifyAuth(endpoint.auth).locked) {
    lines.push('  -b cookies.txt');
  }
  if (isMutatingMethod(method)) {
    const entries = buildFormBodyEntries(params, values, '<CSRF_TOKEN>');
    lines.push('  -H "Content-Type: application/x-www-form-urlencoded"');
    const encoded = entries.map(([k, v]) => `${k}=${v}`).join('&');
    lines.push(`  -d "${encoded || 'csrf=<CSRF_TOKEN>'}"`);
  }
  return lines.join(' \\\n');
}

export function buildFetchSnippet(
  endpoint: ApiEndpointItem,
  serverBaseUrl: string,
  values: Record<string, string> = {},
): string {
  const method = normalizeMethod(endpoint.method);
  const params = parseParameters(endpoint.parameters);
  const url = resolveRequestUrl(serverBaseUrl, endpoint.path);
  const qs = buildQueryString(params, values);
  const fullUrl = qs ? `${url}?${qs}` : url;

  if (!isMutatingMethod(method)) {
    return `const response = await fetch('${fullUrl}', {\n  method: '${method}',\n  credentials: 'same-origin',\n  headers: { Accept: 'application/json' },\n});\nconst data = await response.json();`;
  }

  const entries = buildFormBodyEntries(params, values, '<CSRF_TOKEN>');
  const bodyLines = entries.map(([k, v]) => `  ['${k}', '${v.replace(/'/g, "\\'")}'],`).join('\n');
  return `const body = new URLSearchParams([\n${bodyLines || "  ['csrf', '<CSRF_TOKEN>'],"}\n]);\n\nconst response = await fetch('${fullUrl}', {\n  method: '${method}',\n  credentials: 'same-origin',\n  headers: { Accept: 'application/json' },\n  body,\n});\nconst data = await response.json();`;
}

export function formatResponseBody(raw: string, contentType: string): { formatted: string; isJson: boolean } {
  const text = String(raw ?? '');
  if (!text) return { formatted: '(empty response body)', isJson: false };
  const looksJson =
    contentType.toLowerCase().includes('json') ||
    text.trim().startsWith('{') ||
    text.trim().startsWith('[');
  if (looksJson) {
    try {
      return { formatted: JSON.stringify(JSON.parse(text), null, 2), isJson: true };
    } catch {
      return { formatted: text, isJson: false };
    }
  }
  return { formatted: text, isJson: false };
}

export function buildOpenApiDocument(
  catalog: ApiDocsCatalogPayload,
  serverBaseUrl: string,
): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};
  const tagSet = new Set<string>();

  for (const endpoint of catalog.endpoints) {
    tagSet.add(endpoint.tag);
    const method = normalizeMethod(endpoint.method).toLowerCase();
    const parsedParams = parseParameters(endpoint.parameters);
    const queryParams = parsedParams
      .filter((p) => p.in === 'query')
      .map((p) => ({
        name: p.name,
        in: 'query',
        required: p.required,
        description: p.description,
        schema: p.enumValues?.length
          ? { type: 'string', enum: p.enumValues }
          : { type: p.type.startsWith('integer') ? 'integer' : 'string' },
      }));

    const bodyParams = parsedParams.filter((p) => p.in === 'body');
    const properties: Record<string, unknown> = {};
    for (const p of bodyParams) {
      properties[p.name] = p.isArray
        ? { type: 'array', items: { type: 'string' }, description: p.description }
        : p.enumValues?.length
          ? { type: 'string', enum: p.enumValues, description: p.description }
          : { type: p.type.startsWith('integer') ? 'integer' : 'string', description: p.description };
    }

    const responses: Record<string, unknown> = {};
    for (const resp of inferResponses(endpoint)) {
      responses[resp.status] = {
        description: resp.description,
        content: { [resp.mediaType]: { schema: { type: 'object' } } },
      };
    }

    const operation: Record<string, unknown> = {
      tags: [endpoint.tag],
      summary: endpoint.summary,
      description: endpoint.description,
      parameters: queryParams,
      responses,
    };

    if (bodyParams.length > 0) {
      operation['requestBody'] = {
        content: {
          'application/x-www-form-urlencoded': {
            schema: { type: 'object', properties },
          },
        },
      };
    }

    if (classifyAuth(endpoint.auth).locked) {
      operation['security'] = [{ SessionCookieAuth: [] }];
    }

    if (!paths[endpoint.path]) paths[endpoint.path] = {};
    paths[endpoint.path][method] = operation;
  }

  return {
    openapi: catalog.openapi || '3.0.3',
    info: {
      title: catalog.title || 'Scan2Borrow API',
      version: '1.0.0',
      description: 'OpenAPI specification exported from the live Scan2Borrow API documentation catalog.',
    },
    servers: [{ url: serverBaseUrl || '/scan2borrow' }],
    tags: Array.from(tagSet).map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: {
        SessionCookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'PHPSESSID',
          description: 'Authenticated PHP session cookie established via /api/auth/* login endpoints.',
        },
      },
      schemas: Object.fromEntries(
        API_SCHEMA_DOCS.map((schema) => [
          schema.name,
          {
            type: schema.type,
            description: schema.description,
            properties: Object.fromEntries(
              schema.properties.map((prop) => [
                prop.name,
                { type: prop.type, description: prop.description },
              ]),
            ),
          },
        ]),
      ),
    },
  };
}
