import { TestBed } from '@angular/core/testing';
import { ApiClient, API_FETCH_IMPL } from '@app/core/api/api-client';
import { ApiError } from '@app/core/api/api-error';

describe('ApiClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: ApiClient;

  beforeEach(() => {
    document.head.innerHTML = '<meta name="csrf" content="token-123" />';
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: { result: 'ok' } }),
    });

    TestBed.configureTestingModule({
      providers: [ApiClient, { provide: API_FETCH_IMPL, useValue: fetchMock }],
    });
    client = TestBed.inject(ApiClient);
  });

  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('sends GET requests with query parameters and same-origin credentials', async () => {
    const result = await client.get('/scan2borrow/api/books', { q: 'math', page: 2 });

    expect(result).toEqual({ ok: true, data: { result: 'ok' } });
    expect(fetchMock).toHaveBeenCalledWith(
      '/scan2borrow/api/books?q=math&page=2',
      expect.objectContaining({
        method: 'GET',
        credentials: 'same-origin',
        headers: expect.objectContaining({ Accept: 'application/json' }),
      }),
    );
  });

  it('encodes object POST bodies as form-urlencoded with csrf token', async () => {
    await client.post('/scan2borrow/api/student/holds', { title_id: 7 });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(init.body).toBeInstanceOf(URLSearchParams);
    expect(init.body.get('title_id')).toBe('7');
    expect(init.body.get('csrf')).toBe('token-123');
  });

  it('appends csrf token to FormData POST bodies without overriding Content-Type', async () => {
    const formData = new FormData();
    formData.append('barcode', 'STU-001');

    await client.post('/scan2borrow/api/auth/borrower/login', formData);

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBe(formData);
    expect(formData.get('csrf')).toBe('token-123');
    expect(init.headers['Content-Type']).toBeUndefined();
  });

  it('throws ApiError when response is not ok or payload reports failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 422,
      json: async () => ({ ok: false, errors: ['Barcode is required.'] }),
    });

    await expect(client.post('/scan2borrow/api/auth/borrower/login', {})).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Barcode is required.',
      status: 422,
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: false, message: 'Duplicate entry.' }),
    });

    await expect(client.get('/scan2borrow/api/books')).rejects.toBeInstanceOf(ApiError);
  });

  it('throws a descriptive ApiError when server returns non-JSON HTML', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      headers: { get: () => 'text/html; charset=utf-8' },
      text: async () => '<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN"><html>404</html>',
    });

    await expect(client.get('/scan2borrow/api/auth/session')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: expect.stringContaining('Expected JSON response'),
    });
  });

  it('fetches and caches a csrf token from session when meta tag is empty on POST', async () => {
    document.head.innerHTML = '<meta name="csrf" content="" />';
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({ ok: true, data: { authenticated: false, csrf: 'fresh-csrf-999' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({ ok: true, data: { redirect: '/student/dashboard' } }),
      });

    await client.post('/scan2borrow/api/auth/borrower/login', { barcode: '2024001' });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/scan2borrow/api/auth/session',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin' }),
    );
    const [, postInit] = fetchMock.mock.calls[1];
    expect(postInit.body.get('csrf')).toBe('fresh-csrf-999');
    expect(document.querySelector<HTMLMetaElement>('meta[name="csrf"]')?.content).toBe('fresh-csrf-999');
  });
});
