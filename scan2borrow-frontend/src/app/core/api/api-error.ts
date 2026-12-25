export interface ApiPayload<T = unknown> {
  ok?: boolean;
  success?: boolean;
  message?: string;
  errors?: string[];
  data?: T;
  [key: string]: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly payload: ApiPayload | null;

  constructor(message: string, { status = 0, payload = null }: { status?: number; payload?: ApiPayload | null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}
