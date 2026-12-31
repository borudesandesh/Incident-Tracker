import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';

let mongo;
let app;
let alice;
let bob;
let incidentId;

const as = (token) => ({ Authorization: `Bearer ${token}` });
const register = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'password123' });
  assert.equal(res.status, 201);
  return res.body.token;
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.model('User').init(); // build the unique email index
  app = createApp({ jwtSecret: 'test-secret', clientOrigin: '*' });
  alice = await register('Alice', 'alice@example.com');
  bob = await register('Bob', 'bob@example.com');
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('auth', () => {
  test('logs in with correct password only', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'ALICE@example.com', password: 'password123' });
    assert.equal(ok.status, 200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrong-pass' });
    assert.equal(bad.status, 401);
  });

  test('rejects duplicate email, short password and query operators', async () => {
    const dup = await request(app).post('/api/auth/register').send({ name: 'A', email: 'alice@example.com', password: 'password123' });
    assert.equal(dup.status, 409);
    const short = await request(app).post('/api/auth/register').send({ name: 'C', email: 'c@example.com', password: 'abc' });
    assert.equal(short.status, 400);
    const injection = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
    assert.equal(injection.status, 400);
  });

  test('protects incident routes', async () => {
    assert.equal((await request(app).get('/api/incidents')).status, 401);
    assert.equal((await request(app).get('/api/incidents').set(as('not-a-token'))).status, 401);
  });
});

describe('incidents', () => {
  test('creates an incident and validates input', async () => {
    const missing = await request(app).post('/api/incidents').set(as(alice)).send({ title: 'No details' });
    assert.equal(missing.status, 400);
    const badSeverity = await request(app).post('/api/incidents').set(as(alice))
      .send({ title: 't', description: 'd', service: 's', severity: 'huge' });
    assert.equal(badSeverity.status, 400);

    const res = await request(app).post('/api/incidents').set(as(alice)).send({
      title: 'Checkout returns 502', description: 'Gateway errors', service: 'payments', severity: 'critical',
      status: 'resolved', // must be ignored
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'open');
    assert.equal(res.body.createdBy.name, 'Alice');
    incidentId = res.body._id;
  });

  test('filters and searches, treating regex characters as text', async () => {
    const hit = await request(app).get('/api/incidents?severity=critical&search=pay').set(as(bob));
    assert.equal(hit.body.total, 1);
    const miss = await request(app).get('/api/incidents?search=.*').set(as(bob));
    assert.equal(miss.body.total, 0);
  });

  test('enforces the status workflow and records it', async () => {
    const change = (status) => request(app).patch(`/api/incidents/${incidentId}/status`).set(as(bob)).send({ status });
    assert.equal((await change('open')).status, 409);
    assert.equal((await change('investigating')).status, 200);
    const resolved = await change('resolved');
    assert.ok(resolved.body.resolvedAt);
    assert.equal(resolved.body.timeline.length, 2);
    const reopened = await change('investigating');
    assert.equal(reopened.body.resolvedAt, null);
  });

  test('adds notes, edits fields and reports stats', async () => {
    const note = await request(app).post(`/api/incidents/${incidentId}/notes`).set(as(bob)).send({ message: 'Rolled back' });
    assert.equal(note.status, 201);
    assert.equal(note.body.timeline.at(-1).author.name, 'Bob');
    const edit = await request(app).patch(`/api/incidents/${incidentId}`).set(as(alice)).send({ severity: 'high' });
    assert.equal(edit.body.severity, 'high');
    const stats = await request(app).get('/api/incidents/stats').set(as(alice));
    assert.deepEqual(stats.body, { open: 0, investigating: 1, resolved: 0 });
  });

  test('returns 400 for a malformed id and 404 for a missing one', async () => {
    assert.equal((await request(app).get('/api/incidents/abc').set(as(alice))).status, 400);
    assert.equal((await request(app).get(`/api/incidents/${new mongoose.Types.ObjectId()}`).set(as(alice))).status, 404);
  });

  test('only the reporter can delete', async () => {
    assert.equal((await request(app).delete(`/api/incidents/${incidentId}`).set(as(bob))).status, 403);
    assert.equal((await request(app).delete(`/api/incidents/${incidentId}`).set(as(alice))).status, 204);
  });
});
