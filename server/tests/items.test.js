const { app, request, setupDB, clearDB, teardownDB, registerUser, isoDaysFromNow } = require('./helpers/testApp');
const { Item } = require('../src/models/Item');

beforeAll(setupDB);
afterEach(clearDB);
afterAll(teardownDB);

const milk = () => ({
  name: 'Milk',
  category: 'dairy',
  location: 'fridge',
  quantity: 1,
  unit: 'l',
  expiryDate: isoDaysFromNow(2),
});

async function createItem(auth, overrides = {}) {
  const res = await request(app).post('/api/items').set(auth).send({ ...milk(), ...overrides });
  if (res.status !== 201) throw new Error(JSON.stringify(res.body));
  return res.body.item;
}

describe('item CRUD', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(401);
  });

  it('creates an item, applies defaults and computes freshness', async () => {
    const { auth } = await registerUser();
    const res = await request(app)
      .post('/api/items')
      .set(auth)
      .send({ name: '  Bread ', quantity: '2', expiryDate: isoDaysFromNow(10) });

    expect(res.status).toBe(201);
    expect(res.body.item).toMatchObject({
      name: 'Bread',
      quantity: 2,
      category: 'other',
      location: 'pantry',
      unit: 'pcs',
      status: 'active',
      freshness: 'fresh',
      daysUntilExpiry: 10,
    });
    expect(res.body.item).not.toHaveProperty('owner');
    expect(await Item.countDocuments()).toBe(1);
  });

  it('validates the payload', async () => {
    const { auth } = await registerUser();
    const res = await request(app)
      .post('/api/items')
      .set(auth)
      .send({ name: '', quantity: -1, category: 'toys', expiryDate: 'someday' });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'quantity', 'category', 'expiryDate']));
    expect(await Item.countDocuments()).toBe(0);
  });

  it('returns 400 for malformed JSON', async () => {
    const { auth } = await registerUser();
    const res = await request(app)
      .post('/api/items')
      .set(auth)
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/not valid JSON/);
  });

  it('updates only the given fields and rejects unknown ones', async () => {
    const { auth } = await registerUser();
    const item = await createItem(auth);

    const ok = await request(app).patch(`/api/items/${item.id}`).set(auth).send({ quantity: 0.5 });
    expect(ok.status).toBe(200);
    expect(ok.body.item).toMatchObject({ quantity: 0.5, name: 'Milk' });

    const empty = await request(app).patch(`/api/items/${item.id}`).set(auth).send({});
    expect(empty.status).toBe(400);

    const unknown = await request(app).patch(`/api/items/${item.id}`).set(auth).send({ owner: 'x' });
    expect(unknown.status).toBe(400);
  });

  it('deletes an item', async () => {
    const { auth } = await registerUser();
    const item = await createItem(auth);
    const del = await request(app).delete(`/api/items/${item.id}`).set(auth);
    expect(del.status).toBe(204);
    expect(await Item.countDocuments()).toBe(0);
    const again = await request(app).delete(`/api/items/${item.id}`).set(auth);
    expect(again.status).toBe(404);
  });

  it('returns 400 for an invalid id and 404 for an unknown one', async () => {
    const { auth } = await registerUser();
    expect((await request(app).get('/api/items/123').set(auth)).status).toBe(400);
    expect((await request(app).get('/api/items/64b000000000000000000000').set(auth)).status).toBe(404);
  });

  it("does not let users see or change each other's items", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const item = await createItem(alice.auth);

    expect((await request(app).get(`/api/items/${item.id}`).set(bob.auth)).status).toBe(404);
    expect((await request(app).patch(`/api/items/${item.id}`).set(bob.auth).send({ name: 'x' })).status).toBe(404);
    expect((await request(app).delete(`/api/items/${item.id}`).set(bob.auth)).status).toBe(404);

    const list = await request(app).get('/api/items').set(bob.auth);
    expect(list.body.items).toHaveLength(0);
  });
});

describe('GET /api/items (filtering)', () => {
  let auth;
  beforeEach(async () => {
    ({ auth } = await registerUser());
    await createItem(auth, { name: 'Old yoghurt', expiryDate: isoDaysFromNow(-2) });
    await createItem(auth, { name: 'Milk', expiryDate: isoDaysFromNow(1) });
    await createItem(auth, { name: 'Rice', category: 'grains', location: 'pantry', unit: 'kg', expiryDate: isoDaysFromNow(200) });
    await createItem(auth, { name: 'Peas', category: 'frozen', location: 'freezer', unit: 'g', expiryDate: isoDaysFromNow(60) });
  });

  it('sorts by expiry by default', async () => {
    const res = await request(app).get('/api/items').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.items.map((i) => i.name)).toEqual(['Old yoghurt', 'Milk', 'Peas', 'Rice']);
    expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 4, pages: 1 });
  });

  it('filters by freshness', async () => {
    const names = async (freshness) =>
      (await request(app).get('/api/items').query({ freshness }).set(auth)).body.items.map((i) => i.name);
    expect(await names('expired')).toEqual(['Old yoghurt']);
    expect(await names('expiring')).toEqual(['Milk']);
    expect(await names('fresh')).toEqual(['Peas', 'Rice']);
  });

  it('filters by category, location and a case-insensitive search', async () => {
    const byCat = await request(app).get('/api/items').query({ category: 'grains' }).set(auth);
    expect(byCat.body.items.map((i) => i.name)).toEqual(['Rice']);

    const byLoc = await request(app).get('/api/items').query({ location: 'freezer' }).set(auth);
    expect(byLoc.body.items.map((i) => i.name)).toEqual(['Peas']);

    const search = await request(app).get('/api/items').query({ q: 'YOG' }).set(auth);
    expect(search.body.items.map((i) => i.name)).toEqual(['Old yoghurt']);
  });

  it('treats search text literally (regex characters are escaped)', async () => {
    const res = await request(app).get('/api/items').query({ q: '.*' }).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(0);
  });

  it('paginates', async () => {
    const res = await request(app).get('/api/items').query({ limit: 3, page: 2 }).set(auth);
    expect(res.body.items.map((i) => i.name)).toEqual(['Rice']);
    expect(res.body.pagination).toEqual({ page: 2, limit: 3, total: 4, pages: 2 });
  });

  it('rejects invalid query parameters', async () => {
    const res = await request(app).get('/api/items').query({ sort: 'price', limit: 1000 }).set(auth);
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['sort', 'limit']));
  });
});

describe('status changes and stats', () => {
  it('moves items out of the active list and reports waste rate', async () => {
    const { auth } = await registerUser();
    const a = await createItem(auth, { name: 'Apples', category: 'produce' });
    const b = await createItem(auth, { name: 'Cheese' });
    const c = await createItem(auth, { name: 'Ham', category: 'meat', expiryDate: isoDaysFromNow(-1) });
    await createItem(auth, { name: 'Pasta', category: 'grains', expiryDate: isoDaysFromNow(300) });

    await request(app).patch(`/api/items/${a.id}/status`).set(auth).send({ status: 'consumed' }).expect(200);
    await request(app).patch(`/api/items/${b.id}/status`).set(auth).send({ status: 'consumed' }).expect(200);
    const discarded = await request(app).patch(`/api/items/${c.id}/status`).set(auth).send({ status: 'discarded' });
    expect(discarded.body.item.status).toBe('discarded');
    expect(discarded.body.item.closedAt).toEqual(expect.any(String));

    const active = await request(app).get('/api/items').set(auth);
    expect(active.body.items.map((i) => i.name)).toEqual(['Pasta']);

    const history = await request(app).get('/api/items').query({ status: 'closed' }).set(auth);
    expect(history.body.items).toHaveLength(3);

    const stats = await request(app).get('/api/items/stats').set(auth);
    expect(stats.status).toBe(200);
    expect(stats.body.active).toEqual({ total: 1, expired: 0, expiring: 0, fresh: 1 });
    expect(stats.body.last30Days).toEqual({ consumed: 2, discarded: 1, wasteRate: 33 });
    expect(stats.body.byCategory).toEqual([{ category: 'grains', count: 1 }]);
  });

  it('can restore an item to active', async () => {
    const { auth } = await registerUser();
    const item = await createItem(auth);
    await request(app).patch(`/api/items/${item.id}/status`).set(auth).send({ status: 'consumed' });
    const res = await request(app).patch(`/api/items/${item.id}/status`).set(auth).send({ status: 'active' });
    expect(res.body.item.status).toBe('active');
    expect(res.body.item).not.toHaveProperty('closedAt');
  });

  it('rejects an unknown status', async () => {
    const { auth } = await registerUser();
    const item = await createItem(auth);
    const res = await request(app).patch(`/api/items/${item.id}/status`).set(auth).send({ status: 'eaten' });
    expect(res.status).toBe(400);
  });

  it('returns empty stats for a new user', async () => {
    const { auth } = await registerUser();
    const res = await request(app).get('/api/items/stats').set(auth);
    expect(res.body).toEqual({
      active: { total: 0, expired: 0, expiring: 0, fresh: 0 },
      byCategory: [],
      last30Days: { consumed: 0, discarded: 0, wasteRate: null },
      useSoon: [],
    });
  });

  it('lists use-soon items (expired and expiring) in expiry order', async () => {
    const { auth } = await registerUser();
    await createItem(auth, { name: 'Later', expiryDate: isoDaysFromNow(30) });
    await createItem(auth, { name: 'Soon', expiryDate: isoDaysFromNow(3) });
    await createItem(auth, { name: 'Gone', expiryDate: isoDaysFromNow(-5) });
    const res = await request(app).get('/api/items/stats').set(auth);
    expect(res.body.useSoon.map((i) => i.name)).toEqual(['Gone', 'Soon']);
  });
});

describe('misc', () => {
  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });

  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok', db: 'connected' });
  });
});
