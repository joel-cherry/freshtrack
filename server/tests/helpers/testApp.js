const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../../src/app');

let mongod;
const app = createApp();

async function setupDB() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

async function clearDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function teardownDB() {
  await mongoose.disconnect();
  await mongod.stop();
}

let userCounter = 0;
/** Registers a fresh user and returns an authenticated supertest agent-like helper. */
async function registerUser(overrides = {}) {
  userCounter += 1;
  const body = {
    name: 'Test User',
    email: `user${userCounter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  const auth = { Authorization: `Bearer ${res.body.token}` };
  return { user: res.body.user, token: res.body.token, auth, credentials: body };
}

function isoDaysFromNow(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

module.exports = { app, request, setupDB, clearDB, teardownDB, registerUser, isoDaysFromNow };
