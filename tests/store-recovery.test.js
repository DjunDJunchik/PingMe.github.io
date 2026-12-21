const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createStore } = require('../lib/store');
const { createApp } = require('../server');

const quietLog = { error() {} };

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'pingme-recovery-'));
}

test('a corrupted main file is restored from the daily backup', () => {
  const dir = tempDir();
  const store = createStore({ dir, log: quietLog });
  store.tx((db) => {
    db.users.push({ id: 'u1', email: 'a@b.ru', name: 'Аня' });
    db.sessions.push({ tokenHash: 't1', userId: 'u1', expiresAt: Date.now() + 60000 });
  });

  const file = path.join(dir, 'pingme.json');
  const backups = fs.readdirSync(path.join(dir, 'backups'));
  assert.equal(backups.length, 1, 'после записи должна появиться дневная копия');

  fs.writeFileSync(file, '{"users":[{"id":"u1"', 'utf8');

  const reopened = createStore({ dir, log: quietLog });
  const db = reopened.read();
  assert.equal(db.users.length, 1);
  assert.equal(db.users[0].email, 'a@b.ru');
  assert.equal(db.sessions.length, 1);
  assert.equal(reopened.status.loadState, 'recovered');
  assert.ok(reopened.status.recoveredFromBackup);

  const reparsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(reparsed.users.length, 1, 'восстановленные данные должны лечь в основной файл');
  assert.ok(fs.existsSync(reopened.status.preservedCorruptFile), 'битый файл должен сохраниться как улика');
});

test('a corrupted file without backups is preserved instead of being overwritten', () => {
  const dir = tempDir();
  const file = path.join(dir, 'pingme.json');
  fs.writeFileSync(file, 'not a json at all', 'utf8');

  const store = createStore({ dir, log: quietLog });
  assert.deepEqual(store.read(), { users: [], pairs: [], sessions: [], data: {} });
  assert.equal(store.status.loadState, 'lost');
  assert.ok(store.status.preservedCorruptFile);
  assert.ok(fs.existsSync(store.status.preservedCorruptFile));
  assert.equal(fs.existsSync(file), false, 'битый файл не должен оставаться под рабочим именем');
});

test('daily backup keeps the data written by the last transaction', () => {
  const dir = tempDir();
  const store = createStore({ dir, log: quietLog });
  store.tx((db) => {
    db.pairs.push({ id: 'p1', memberIds: ['u1'] });
  });

  const [name] = fs.readdirSync(path.join(dir, 'backups'));
  assert.match(name, /^pingme-\d{4}-\d{2}-\d{2}\.json$/);
  const parsed = JSON.parse(fs.readFileSync(path.join(dir, 'backups', name), 'utf8'));
  assert.equal(parsed.pairs.length, 1);
});

test('health reports live storage diagnostics and record counts', async () => {
  const app = createApp({ dataDir: tempDir() });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();

  try {
    const registered = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'diag@example.com', password: 'vernyy-parol', name: 'Диаг' }),
    });
    assert.equal(registered.status, 201);

    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.counts.users, 1);
    assert.equal(body.counts.sessions, 1);
    assert.equal(body.storage.exists, true);
    assert.ok(body.storage.backups >= 1);
    assert.equal(body.storage.loadState, 'ok');
    assert.ok(body.storage.file.endsWith('pingme.json'));
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
});
