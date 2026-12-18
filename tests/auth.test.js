const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, newSessionToken, hashToken } = require('../lib/auth');

test('hashPassword produces a salted hash that verifies', () => {
  const first = hashPassword('vernyy-parol');
  const second = hashPassword('vernyy-parol');
  assert.notEqual(first, second);
  assert.equal(verifyPassword('vernyy-parol', first), true);
  assert.equal(verifyPassword('vernyy-parol', second), true);
});

test('verifyPassword rejects a wrong password and a broken hash', () => {
  const hash = hashPassword('vernyy-parol');
  assert.equal(verifyPassword('drugoi-parol', hash), false);
  assert.equal(verifyPassword('vernyy-parol', 'garbage'), false);
});

test('newSessionToken is long, random and its hash is stable', () => {
  const a = newSessionToken();
  const b = newSessionToken();
  assert.notEqual(a, b);
  assert.ok(a.length >= 40);
  assert.equal(hashToken(a), hashToken(a));
  assert.match(hashToken(a), /^[a-f0-9]{64}$/);
});
