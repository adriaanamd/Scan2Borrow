export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type AuthFilterLevel =
  | 'all'
  | 'public'
  | 'session'
  | 'borrower'
  | 'guest'
  | 'staff'
  | 'admin';

export interface ApiEndpointItem {
  method: string;
  path: string;
  tag: string;
  summary: string;
  description: string;
  auth: string;
  parameters: string[];
  response: string;
}

export interface ApiDocsCatalogPayload {
  openapi: string;
  title: string;
  endpoints: ApiEndpointItem[];
}

export type ParameterLocation = 'query' | 'body' | 'header';

export interface ParsedApiParameter {
  name: string;
  in: ParameterLocation;
  type: string;
  required: boolean;
  description: string;
  enumValues?: string[];
  isArray?: boolean;
  isCsrf?: boolean;
  placeholder: string;
}

export interface ApiResponseDoc {
  status: string;
  description: string;
  mediaType: string;
  tone: 'success' | 'redirect' | 'client' | 'server';
}

export interface ApiAuthMeta {
  level: Exclude<AuthFilterLevel, 'all'>;
  label: string;
  shortLabel: string;
  locked: boolean;
  requiresCsrf: boolean;
}

export interface ApiExecutionResult {
  method: HttpMethod;
  url: string;
  status: number;
  statusText: string;
  durationMs: number;
  contentType: string;
  headers: Array<{ key: string; value: string }>;
  body: string;
  formattedBody: string;
  isJson: boolean;
  ok: boolean;
  networkError?: string;
}

export interface ApiSchemaPropertyDoc {
  name: string;
  type: string;
  required?: boolean;
  description: string;
}

export interface ApiSchemaDoc {
  name: string;
  type: 'object' | 'array';
  description: string;
  properties: ApiSchemaPropertyDoc[];
  example: Record<string, unknown>;
}

export interface ApiServerOption {
  label: string;
  url: string;
  description: string;
}

export interface ApiEndpointGroup {
  tag: string;
  slug: string;
  endpoints: ApiEndpointItem[];
}
