'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const { createStore } = require('../lib/store');
const { createApp } = require('../server');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pingme-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the last successful save survives damaged JSON including a valid but empty object', (t) => {
  const dir = tempDir(t);
  const store = createStore({ dir });
  store.tx((db) => db.users.push({ id: 1 }));
  store.tx((db) => db.users.push({ id: 2 }));
  fs.writeFileSync(store.file, '{}');
  const recovered = createStore({ dir });
  assert.equal(recovered.status.loadState, 'recovered');
  assert.equal(recovered.read().users.length, 2);
});

test('failed file writes and aborted mutations never appear in the live data', (t) => {
  const store = createStore({ dir: tempDir(t) });
  store.tx((db) => db.users.push({ id: 1 }));
  assert.throws(() => store.tx((db) => { db.users.length = 0; throw Error('cancel'); }));
  fs.mkdirSync(store.file + '.' + process.pid + '.tmp');
  assert.throws(() => store.tx((db) => db.users.push({ id: 2 })));
  assert.deepEqual(store.read().users, [{ id: 1 }]);
  assert.deepEqual(JSON.parse(fs.readFileSync(store.file)).users, [{ id: 1 }]);
});

test('Render refuses to silently create temporary user accounts without PostgreSQL', () => {
  const before = process.env.RENDER;
  try {
    process.env.RENDER = 'true';
    assert.throws(() => createApp({ connectionString: '' }), /DATABASE_URL/);
  } finally {
    if (before === undefined) delete process.env.RENDER;
    else process.env.RENDER = before;
  }
});

// PGlite runs PostgreSQL in this process. Tests never read the production URL.
function testPool(pg) {
  const query = (sql, args) => pg.query(sql, args);
  return { query, connect: async () => ({ query, release() {} }), end: async () => {} };
}

async function start(t, pg) {
  const app = createApp({ pool: testPool(pg), dataDir: tempDir(t) });
  await app.store.init();
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + app.server.address().port;
  const close = async () => {
    if (app.server.listening) await new Promise((resolve) => app.server.close(resolve));
  };
  t.after(close);
  async function call(url, cookie = '', body) {
    return fetch(base + url, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-forwarded-proto': 'https' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  return { call, close, app };
}

test('Postgres keeps both logins, pair, photo, shared data and logout across fresh servers', async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const a = await start(t, pg);
  async function register(email, name) {
    const r = await a.call('/api/auth/register', '', { name, email, password: 'testing-password' });
    assert.equal(r.status, 201);
    const cookie = r.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly.*Max-Age=31536000.*Secure/);
    return cookie.split(';')[0];
  }
  const first = await register('one@example.org', 'Первый');
  const second = await register('two@example.org', 'Второй');
  const pair = await (await a.call('/api/pair', first, {})).json();
  assert.equal((await a.call('/api/pair/join', second, { code: pair.pair.inviteCode })).status, 200);
  assert.equal((await a.call('/api/state/shopping', first, { title: 'Хлеб' })).status, 201);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const avatar = await (await a.call('/api/profile/avatar', first, { dataUrl: 'data:image/png;base64,' + png })).json();
  assert.ok(avatar.user.avatar);
  await a.close();

  const b = await start(t, pg);
  const info = await (await b.call('/api/health')).json();
  assert.equal(info.storage, 'postgres');
  assert.equal(info.counts, undefined);
  const auth = await (await b.call('/api/auth/me', first)).json();
  assert.equal(auth.user.name, 'Первый');
  const state = await (await b.call('/api/state', second)).json();
  assert.equal(state.pair.members.length, 2);
  assert.equal(state.sections.shopping[0].title, 'Хлеб');
  assert.equal(Buffer.from(await (await b.call(avatar.user.avatar, first)).arrayBuffer()).toString('base64'), png);
  await assert.rejects(b.app.store.run(() => b.app.store.tx((db) => {
    db.users.length = 0;
    throw Error('cancel');
  })), /cancel/);
  assert.equal((await b.call('/api/auth/me', first)).status, 200);
  assert.equal((await b.call('/api/auth/logout', second, {})).status, 200);
  await b.close();

  const c = await start(t, pg);
  assert.equal((await c.call('/api/auth/me', second)).status, 401);
  assert.equal((await c.call('/api/auth/me', first)).status, 200);
  const latest = (await pg.query('SELECT body FROM pingme_backups ORDER BY day DESC LIMIT 1')).rows[0];
  assert.equal(latest.body.sessions.length, 1);
  assert.equal(latest.body.users.length, 2);
});
