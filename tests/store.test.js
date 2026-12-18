const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore } = require('../lib/store');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'pingme-store-'));
}

test('store persists a user to disk and reloads it', () => {
  const dir = tempDir();
  const store = createStore({ dir });
  store.tx((db) => {
    db.users.push({ id: 'u1', email: 'a@b.ru', name: 'Аня' });
  });

  const reopened = createStore({ dir });
  const db = reopened.read();
  assert.equal(db.users.length, 1);
  assert.equal(db.users[0].email, 'a@b.ru');
});

test('store writes valid JSON even after many sequential updates', () => {
  const dir = tempDir();
  const store = createStore({ dir });
  for (let i = 0; i < 25; i += 1) {
    store.tx((db) => {
      db.users.push({ id: `u${i}` });
    });
  }
  const raw = fs.readFileSync(path.join(dir, 'pingme.json'), 'utf8');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.users.length, 25);
});

test('store starts with an empty schema', () => {
  const store = createStore({ dir: tempDir() });
  const db = store.read();
  assert.deepEqual(db, { users: [], pairs: [], sessions: [], data: {} });
});
