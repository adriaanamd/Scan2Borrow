import { ApiError } from '@app/core/api/api-error';

describe('ApiError', () => {
  it('stores status and payload alongside message', () => {
    const payload = { ok: false, errors: ['Invalid credentials'] };
    const error = new ApiError('Invalid credentials', { status: 401, payload });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.message).toBe('Invalid credentials');
    expect(error.status).toBe(401);
    expect(error.payload).toBe(payload);
  });

  it('defaults status to 0 and payload to null', () => {
    const error = new ApiError('Network failure');
    expect(error.status).toBe(0);
    expect(error.payload).toBeNull();
  });
});
