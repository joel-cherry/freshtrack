/**
 * Thin wrapper around fetch that:
 *  - prefixes /api and attaches the auth token
 *  - turns every failure (HTTP error or network error) into an ApiError
 *    with a user-friendly message and optional field-level details
 */
export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  /** { fieldName: message } map, handy for showing errors next to form inputs. */
  get fieldErrors() {
    return Object.fromEntries(this.details.filter((d) => d.field).map((d) => [d.field, d.message]));
  }
}

const TOKEN_KEY = 'freshtrack.token';
let unauthorizedHandler = null;

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Registered by AuthProvider so an expired session logs the user out wherever it happens. */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

function toQueryString(params = {}) {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
}

export async function request(path, { method = 'GET', body, query } = {}) {
  const headers = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status})`;
    const error = new ApiError(response.status, message, data?.error?.details);
    // A 401 on anything but the login/register forms means the session is no longer valid.
    if (response.status === 401 && token && unauthorizedHandler) unauthorizedHandler();
    throw error;
  }

  return data;
}
