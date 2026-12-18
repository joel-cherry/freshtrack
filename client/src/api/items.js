import { request } from './client';

export const itemsApi = {
  list: (query) => request('/items', { query }),
  stats: () => request('/items/stats'),
  create: (data) => request('/items', { method: 'POST', body: data }),
  update: (id, data) => request(`/items/${id}`, { method: 'PATCH', body: data }),
  setStatus: (id, status) => request(`/items/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => request(`/items/${id}`, { method: 'DELETE' }),
};
