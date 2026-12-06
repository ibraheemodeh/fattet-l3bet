'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../server/multiplayer.cjs');

test('network API rejects unauthenticated room access and premature start', async (t) => {
  const { server } = createApp({ savePath: null });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
  const base = 'http://127.0.0.1:' + server.address().port;
  async function post(path, payload) {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return { status: response.status, body: await response.json() };
  }
  const bad = await post('/api/rooms', { game: 'game05', name: 'blocked' });
  assert.equal(bad.status, 400);
  const created = await post('/api/rooms', { game: 'tarneeb', name: 'host' });
  assert.equal(created.status, 201);
  const code = created.body.code;
  assert.match(code, /^[A-F0-9]{6}$/);
  const path = '/api/rooms/' + code;
  const anonymous = await post(path + '/view', {});
  assert.equal(anonymous.status, 401);
  const fake = await post(path + '/view', { session: 'wrong-token' });
  assert.equal(fake.status, 401);
  const premature = await post(path + '/start', { session: created.body.session, bots: false });
  assert.equal(premature.status, 409);
  const legitimate = await post(path + '/view', { session: created.body.session });
  assert.equal(legitimate.status, 200);
  assert.equal(legitimate.body.status, 'waiting');
  assert.equal(legitimate.body.revision, created.body.revision);
});

test('network rejects cross-origin requests, form posts and unauthorized starts for all four games', async (t) => {
  const { server } = createApp({ savePath: null });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
  const base = 'http://127.0.0.1:' + server.address().port;
  async function post(path, payload, headers = {}) {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(payload)
    });
    return { status: response.status, body: await response.json() };
  }
  for (const game of ['tarneeb', 'syrian', '400', 'trix-complex']) {
    const blockedOrigin = await post('/api/rooms', { game, name: 'host' }, { origin: 'https://attacker.example' });
    assert.equal(blockedOrigin.status, 403, game + ': cross-site origin');
    const blockedType = await post('/api/rooms', { game, name: 'host' }, { 'content-type': 'text/plain' });
    assert.equal(blockedType.status, 415, game + ': content type');
    const created = await post('/api/rooms', { game, name: 'host' });
    assert.equal(created.status, 201, game + ': create');
    const path = '/api/rooms/' + created.body.code;
    const guest = await post(path + '/join', { name: 'guest' });
    assert.equal(guest.status, 200, game + ': join');
    assert.notEqual(guest.body.session, created.body.session, game + ': unique session');
    assert.equal((await post(path + '/start', { session: guest.body.session, bots: true })).status, 403, game + ': only host starts');
    assert.equal((await post(path + '/start', { session: created.body.session, bots: false })).status, 409, game + ': incomplete seats');
    const started = await post(path + '/start', { session: created.body.session, bots: true });
    assert.equal(started.status, 200, game + ': start with bots');
    assert.equal(started.body.status, 'playing', game + ': started');
    assert.equal((await post(path + '/action', { session: guest.body.session, revision: created.body.revision, type: 'card', value: 'XX' })).status, 409, game + ': stale revision');
  }
});
