const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeEmail,
  validateRegistration,
  createInviteCode,
  normalizeInviteCode,
  sanitizeItem,
  questionForDate,
  isValidDate,
  QUESTION_POOL,
  normalizeDock,
  DEFAULT_DOCK,
} = require('../lib/domain');

test('normalizeEmail trims and lowercases', () => {
  assert.equal(normalizeEmail('  Anna@Example.COM '), 'anna@example.com');
});

test('validateRegistration accepts a correct registration', () => {
  const result = validateRegistration({
    email: 'a@b.ru',
    password: 'vernyy-parol',
    name: '  Аня  ',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    email: 'a@b.ru',
    password: 'vernyy-parol',
    name: 'Аня',
  });
});

test('validateRegistration rejects bad email, short password and empty name', () => {
  const result = validateRegistration({ email: 'not-an-email', password: '123', name: '   ' });
  assert.equal(result.ok, false);
  const fields = result.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['email', 'name', 'password']);
});

test('createInviteCode returns 8 unambiguous characters', () => {
  for (let i = 0; i < 50; i += 1) {
    const code = createInviteCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
  }
});

test('normalizeInviteCode uppercases and strips spaces and dashes', () => {
  assert.equal(normalizeInviteCode(' ab12-cd34 '), 'AB12CD34');
});

test('sanitizeItem normalizes a shopping item', () => {
  const result = sanitizeItem('shopping', { title: '  Молоко ', qty: '2' });
  assert.equal(result.ok, true);
  assert.equal(result.value.title, 'Молоко');
  assert.equal(result.value.qty, 2);
  assert.equal(result.value.done, false);
});

test('sanitizeItem rejects an empty title and an unknown section', () => {
  assert.equal(sanitizeItem('shopping', { title: '   ' }).ok, false);
  assert.equal(sanitizeItem('nope', { title: 'x' }).ok, false);
});

test('sanitizeItem validates budget kind and amount', () => {
  const ok = sanitizeItem('budget', { kind: 'expense', amount: '125.50', category: 'Еда' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.amount, 125.5);

  const bad = sanitizeItem('budget', { kind: 'gift', amount: '-5' });
  assert.equal(bad.ok, false);
});

test('sanitizeItem supports partial updates and keeps omitted fields out', () => {
  const result = sanitizeItem('tasks', { done: true }, { partial: true });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, { done: true });
});

test('sanitizeItem rejects a too long text field', () => {
  const result = sanitizeItem('notes', { title: 'x', body: 'y'.repeat(5000) });
  assert.equal(result.ok, false);
});

test('isValidDate accepts real dates only', () => {
  assert.equal(isValidDate('2026-12-18'), true);
  assert.equal(isValidDate('2026-02-31'), false);
  assert.equal(isValidDate('18.12.2026'), false);
});

test('questionForDate is stable per date and comes from the pool', () => {
  const first = questionForDate('2026-12-18');
  assert.equal(first, questionForDate('2026-12-18'));
  assert.ok(QUESTION_POOL.includes(first));
});

test('normalizeDock keeps only known paths, drops duplicates and caps at five', () => {
  assert.deepEqual(normalizeDock(['/tasks', '/tasks', '/nope', '/wishes']), ['/tasks', '/wishes']);
  assert.deepEqual(
    normalizeDock(['/', '/shopping', '/movies', '/tasks', '/notes', '/plans', '/calendar']),
    ['/', '/shopping', '/movies', '/tasks', '/notes'],
  );
});

test('normalizeDock falls back to the default dock for junk input', () => {
  assert.deepEqual(normalizeDock(null), DEFAULT_DOCK);
  assert.deepEqual(normalizeDock([]), DEFAULT_DOCK);
  assert.deepEqual(normalizeDock('tasks'), DEFAULT_DOCK);
});

test('mood accepts a valid entry and rejects unknown values', () => {
  const ok = sanitizeItem('mood', { date: '2026-12-18', mood: 'calm', wellbeing: 'good' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.mood, 'calm');
  assert.equal(ok.value.wellbeing, 'good');

  const unknownMood = sanitizeItem('mood', { date: '2026-12-18', mood: 'sunny' });
  assert.equal(unknownMood.ok, false);

  const unknownWellbeing = sanitizeItem('mood', { date: '2026-12-18', mood: 'calm', wellbeing: 'great' });
  assert.equal(unknownWellbeing.ok, false);

  const noDate = sanitizeItem('mood', { mood: 'calm' });
  assert.equal(noDate.ok, false);
});
