const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'pingme-api-'));
}

async function startServer() {
  const app = createApp({ dataDir: tempDir() });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const close = () => new Promise((resolve) => app.server.close(resolve));
  return { base, close };
}

function makeClient(base) {
  let cookie = '';
  async function call(method, urlPath, body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const res = await fetch(base + urlPath, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
    });
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookie) {
      const [pair] = raw.split(';');
      if (pair.startsWith('pingme_sid=')) cookie = pair;
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, json, text, headers: res.headers };
  }
  return {
    get: (p, h) => call('GET', p, undefined, h),
    post: (p, b, h) => call('POST', p, b, h),
    patch: (p, b, h) => call('PATCH', p, b, h),
    put: (p, b, h) => call('PUT', p, b, h),
    del: (p, h) => call('DELETE', p, undefined, h),
    getCookie: () => cookie,
  };
}

async function register(client, email, name = 'Пользователь') {
  return client.post('/api/auth/register', { email, password: 'vernyy-parol', name });
}

test('health endpoint answers', async () => {
  const { base, close } = await startServer();
  try {
    const res = await fetch(base + '/api/health');
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
  } finally {
    await close();
  }
});

test('registration creates a user, sets a secure cookie and rejects duplicates', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    const res = await register(anna, 'anna@example.com', 'Аня');
    assert.equal(res.status, 201);
    assert.equal(res.json.user.email, 'anna@example.com');
    assert.equal(res.json.user.name, 'Аня');
    assert.equal(res.json.user.pairId, null);
    assert.equal(res.json.user.passwordHash, undefined);

    const rawCookie = res.headers.getSetCookie().join(';');
    assert.match(rawCookie, /HttpOnly/i);
    assert.match(rawCookie, /SameSite=Lax/i);

    const duplicate = await register(makeClient(base), 'anna@example.com');
    assert.equal(duplicate.status, 409);
  } finally {
    await close();
  }
});

test('login rejects a wrong password and accepts the right one', async () => {
  const { base, close } = await startServer();
  try {
    await register(makeClient(base), 'borya@example.com', 'Боря');

    const wrong = await makeClient(base).post('/api/auth/login', {
      email: 'borya@example.com',
      password: 'ne-tot',
    });
    assert.equal(wrong.status, 401);

    const right = await makeClient(base).post('/api/auth/login', {
      email: 'borya@example.com',
      password: 'vernyy-parol',
    });
    assert.equal(right.status, 200);
    assert.equal(right.json.user.email, 'borya@example.com');
  } finally {
    await close();
  }
});

test('a pair is created by an invite code and joins two users', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com', 'Аня');
    const created = await anna.post('/api/pair', {});
    assert.equal(created.status, 201);
    const code = created.json.pair.inviteCode;
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);

    const borya = makeClient(base);
    await register(borya, 'borya@example.com', 'Боря');
    const joined = await borya.post('/api/pair/join', { code });
    assert.equal(joined.status, 200);
    assert.equal(joined.json.pair.members.length, 2);

    const me = await borya.get('/api/auth/me');
    assert.equal(me.json.user.pairId, created.json.pair.id);
    assert.equal(me.json.pair.members.length, 2);
  } finally {
    await close();
  }
});

test('an invite code cannot be used twice', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com');
    const { json } = await anna.post('/api/pair', {});

    const borya = makeClient(base);
    await register(borya, 'borya@example.com');
    assert.equal((await borya.post('/api/pair/join', { code: json.pair.inviteCode })).status, 200);

    const vera = makeClient(base);
    await register(vera, 'vera@example.com');
    const third = await vera.post('/api/pair/join', { code: json.pair.inviteCode });
    assert.equal(third.status, 400);
  } finally {
    await close();
  }
});

test('data is shared inside a pair and hidden from outsiders', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com', 'Аня');
    const created = await anna.post('/api/pair', {});
    const code = created.json.pair.inviteCode;

    const borya = makeClient(base);
    await register(borya, 'borya@example.com', 'Боря');
    await borya.post('/api/pair/join', { code });

    const item = await anna.post('/api/state/shopping', { title: 'Молоко', qty: 2 });
    assert.equal(item.status, 201);
    assert.equal(item.json.item.title, 'Молоко');

    const boryaState = await borya.get('/api/state');
    assert.equal(boryaState.status, 200);
    assert.equal(boryaState.json.sections.shopping.length, 1);
    assert.equal(boryaState.json.sections.shopping[0].title, 'Молоко');

    // An outsider without a pair sees nothing and cannot mutate the item.
    const vera = makeClient(base);
    await register(vera, 'vera@example.com', 'Вера');
    assert.equal((await vera.get('/api/state')).status, 403);
    assert.equal((await vera.post('/api/state/shopping', { title: 'Взлом' })).status, 403);

    // An outsider inside her own pair still cannot touch another pair's item.
    const oleg = makeClient(base);
    await register(oleg, 'oleg@example.com', 'Олег');
    const otherPair = await oleg.post('/api/pair', {});
    await vera.post('/api/pair/join', { code: otherPair.json.pair.inviteCode });
    const hijack = await vera.patch(`/api/state/shopping/${item.json.item.id}`, { title: 'Взлом' });
    assert.equal(hijack.status, 404);
  } finally {
    await close();
  }
});

test('the question of the day and both answers are stored', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com', 'Аня');
    const created = await anna.post('/api/pair', {});

    const borya = makeClient(base);
    await register(borya, 'borya@example.com', 'Боря');
    await borya.post('/api/pair/join', { code: created.json.pair.inviteCode });

    const set = await anna.post('/api/daily', { date: '2026-12-18', question: 'Куда поедем летом?' });
    assert.equal(set.status, 200);
    assert.equal(set.json.daily.question, 'Куда поедем летом?');

    assert.equal((await anna.post('/api/daily/answer', { date: '2026-12-18', text: 'В Португалию' })).status, 200);
    assert.equal((await borya.post('/api/daily/answer', { date: '2026-12-18', text: 'В горы' })).status, 200);

    const state = await borya.get('/api/state');
    const day = state.json.daily['2026-12-18'];
    assert.equal(day.question, 'Куда поедем летом?');
    assert.equal(day.answers.length, 2);
    assert.deepEqual(day.answers.map((a) => a.text).sort(), ['В Португалию', 'В горы']);
  } finally {
    await close();
  }
});

test('a wish is commented by both partners and hidden from outsiders', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com', 'Полина');
    const created = await anna.post('/api/pair', {});

    const borya = makeClient(base);
    await register(borya, 'borya@example.com', 'Андрей');
    await borya.post('/api/pair/join', { code: created.json.pair.inviteCode });

    const wish = await anna.post('/api/state/wishes', { title: 'Наушники', note: 'Белые, с шумоподавлением' });
    assert.equal(wish.status, 201);
    assert.deepEqual(wish.json.item.comments, []);

    const first = await borya.post(`/api/state/wishes/${wish.json.item.id}/comments`, { text: 'Отличная идея' });
    assert.equal(first.status, 200);
    const second = await anna.post(`/api/state/wishes/${wish.json.item.id}/comments`, { text: 'Тогда берём' });
    assert.equal(second.status, 200);

    const state = await borya.get('/api/state');
    const stored = state.json.sections.wishes.find((item) => item.id === wish.json.item.id);
    assert.equal(stored.comments.length, 2);
    assert.deepEqual(stored.comments.map((comment) => comment.text), ['Отличная идея', 'Тогда берём']);

    const vera = makeClient(base);
    await register(vera, 'vera@example.com', 'Вера');
    const oleg = makeClient(base);
    await register(oleg, 'oleg@example.com', 'Олег');
    const otherPair = await oleg.post('/api/pair', {});
    await vera.post('/api/pair/join', { code: otherPair.json.pair.inviteCode });
    const hijack = await vera.post(`/api/state/wishes/${wish.json.item.id}/comments`, { text: 'Взлом' });
    assert.equal(hijack.status, 404);
  } finally {
    await close();
  }
});

test('unauthenticated access is refused and logout drops the session', async () => {
  const { base, close } = await startServer();
  try {
    const guest = makeClient(base);
    assert.equal((await guest.get('/api/state')).status, 401);
    assert.equal((await guest.get('/api/auth/me')).status, 401);

    const anna = makeClient(base);
    await register(anna, 'anna@example.com');
    assert.equal((await anna.get('/api/auth/me')).status, 200);
    assert.equal((await anna.post('/api/auth/logout', {})).status, 200);
    assert.equal((await anna.get('/api/auth/me')).status, 401);
  } finally {
    await close();
  }
});

test('a mutation from a foreign origin is refused', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'anna@example.com');
    const res = await anna.post('/api/pair', {}, { origin: 'https://evil.example' });
    assert.equal(res.status, 403);
  } finally {
    await close();
  }
});

test('the app shell is served for the root and for deep links', async () => {
  const { base, close } = await startServer();
  try {
    const root = await fetch(base + '/');
    assert.equal(root.status, 200);
    assert.match(await root.text(), /PingMe/);

    const deep = await fetch(base + '/shopping');
    assert.equal(deep.status, 200);
    assert.match(await deep.text(), /PingMe/);

    const traversal = await fetch(base + '/..%2fpackage.json');
    assert.notEqual(traversal.status, 200);
  } finally {
    await close();
  }
});

test('the dock is editable per user and survives a reload', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'dock@example.com', 'Аня');

    const before = await anna.get('/api/auth/me');
    assert.deepEqual(before.json.user.dock, ['/', '/shopping', '/tasks', '/calendar', '/wishes']);

    const saved = await anna.put('/api/settings/dock', { dock: ['/wishes', '/tasks', '/nope', '/wishes'] });
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.json.dock, ['/wishes', '/tasks']);

    const after = await anna.get('/api/auth/me');
    assert.deepEqual(after.json.user.dock, ['/wishes', '/tasks']);
  } finally {
    await close();
  }
});

test('mood of the day is stored, updated and shared with the partner', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'mood-anna@example.com', 'Аня');
    const created = await anna.post('/api/pair', {});
    const code = created.json.pair.inviteCode;

    const borya = makeClient(base);
    await register(borya, 'mood-borya@example.com', 'Боря');
    await borya.post('/api/pair/join', { code });

    const today = new Date().toISOString().slice(0, 10);
    const entry = await anna.post('/api/state/mood', { date: today, mood: 'calm', wellbeing: 'good' });
    assert.equal(entry.status, 201);
    assert.equal(entry.json.item.mood, 'calm');

    const updated = await anna.patch(`/api/state/mood/${entry.json.item.id}`, { mood: 'joyful' });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.item.mood, 'joyful');

    const boryaState = await borya.get('/api/state');
    const moods = boryaState.json.sections.mood;
    assert.equal(moods.length, 1);
    assert.equal(moods[0].mood, 'joyful');
    assert.equal(moods[0].wellbeing, 'good');

    const invalid = await anna.post('/api/state/mood', { date: today, mood: 'sunny' });
    assert.equal(invalid.status, 400);
  } finally {
    await close();
  }
});

const PNG_1PX =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('a profile photo is uploaded, served and shared with the partner', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'photo-anna@example.com', 'Аня');
    const created = await anna.post('/api/pair', {});
    const code = created.json.pair.inviteCode;
    const borya = makeClient(base);
    await register(borya, 'photo-borya@example.com', 'Боря');
    await borya.post('/api/pair/join', { code });

    const uploaded = await anna.post('/api/profile/avatar', {
      dataUrl: `data:image/png;base64,${PNG_1PX}`,
    });
    assert.equal(uploaded.status, 200);
    const avatar = uploaded.json.user.avatar;
    assert.match(avatar, /^\/media\/[a-f0-9-]+\.png$/);

    const file = await fetch(base + avatar);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('content-type'), 'image/png');
    const bytes = Buffer.from(await file.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);

    const me = await anna.get('/api/auth/me');
    assert.equal(me.json.user.avatar, avatar);
    const partnerState = await borya.get('/api/state');
    const annaMember = partnerState.json.pair.members.find((member) => member.name === 'Аня');
    assert.equal(annaMember.avatar, avatar);
  } finally {
    await close();
  }
});

test('an avatar that is not a real image is refused', async () => {
  const { base, close } = await startServer();
  try {
    const anna = makeClient(base);
    await register(anna, 'photo-bad@example.com', 'Аня');

    const html = await anna.post('/api/profile/avatar', {
      dataUrl: 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
    });
    assert.equal(html.status, 400);
    assert.equal(html.json.error.code, 'UNSUPPORTED_IMAGE');

    const fake = await anna.post('/api/profile/avatar', {
      dataUrl: `data:image/png;base64,${Buffer.from('not a png at all').toString('base64')}`,
    });
    assert.equal(fake.status, 400);
    assert.equal(fake.json.error.code, 'UNSUPPORTED_IMAGE');

    const escaper = await fetch(base + '/media/..%2f..%2fserver.js');
    assert.notEqual(escaper.status, 200);
  } finally {
    await close();
  }
});

test('Home Screen, manifest and browser icon URLs return actual icon files', async () => {
  const { base, close } = await startServer();
  try {
    const html = await (await fetch(base + '/shopping')).text();
    const touch = html.match(/<link rel="apple-touch-icon"[^>]*href="([^"]+)"/)[1];
    const manifest = html.match(/<link rel="manifest" href="([^"]+)"/)[1];
    const { icons } = await (await fetch(base + manifest)).json();
    assert.ok(icons.some((i) => i.sizes === '192x192'));
    assert.ok(icons.some((i) => i.sizes === '512x512'));
    for (const [url, size] of [[touch, 180], ['/_gw/icon', 180], ['/apple-touch-icon.png', 180],
      ...icons.map((icon) => [icon.src, parseInt(icon.sizes, 10)])]) {
      const r = await fetch(base + url);
      assert.equal(r.status, 200);
      assert.equal(r.headers.get('content-type'), 'image/png');
      const buf = Buffer.from(await r.arrayBuffer());
      assert.equal(buf.subarray(1, 4).toString(), 'PNG');
      assert.equal(buf.readUInt32BE(16), size);
      assert.equal(buf.readUInt32BE(20), size);
    }
    const tabs = Array.from(html.matchAll(/<link rel="icon"[^>]*href="([^"]+)"/g), (match) => match[1]);
    assert.ok(tabs.length);
    for (const url of [...tabs, '/favicon.ico']) {
      const r = await fetch(base + url);
      assert.match(r.headers.get('content-type'), /^image[/]/);
    }
  } finally {
    await close();
  }
});
