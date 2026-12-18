import { ApiError, onUnauthorized, request, tokenStore } from './client';

function mockFetch(status, body) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  });
}

describe('api client', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends JSON with the auth token and builds the query string', async () => {
    tokenStore.set('abc');
    mockFetch(200, { ok: true });
    await request('/items', { method: 'POST', body: { a: 1 }, query: { q: 'milk', category: '', page: 2 } });

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/items?q=milk&page=2');
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.body).toBe('{"a":1}');
  });

  it('turns error responses into ApiError with field errors', async () => {
    mockFetch(400, { error: { message: 'Validation failed', details: [{ field: 'name', message: 'Name is required' }] } });
    const err = await request('/items').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.fieldErrors).toEqual({ name: 'Name is required' });
  });

  it('reports network failures with a friendly message', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await request('/items').catch((e) => e);
    expect(err.status).toBe(0);
    expect(err.message).toMatch(/Cannot reach the server/);
  });

  it('handles non-JSON error bodies', async () => {
    mockFetch(502, undefined);
    const err = await request('/items').catch((e) => e);
    expect(err.message).toBe('Request failed (502)');
  });

  it('calls the unauthorized handler when a logged-in request gets 401', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    tokenStore.set('expired');
    mockFetch(401, { error: { message: 'Session expired' } });
    await expect(request('/items')).rejects.toThrow('Session expired');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('returns null for 204 responses', async () => {
    mockFetch(204);
    await expect(request('/items/1', { method: 'DELETE' })).resolves.toBeNull();
  });
});
