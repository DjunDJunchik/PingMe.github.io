'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const read = (file) => fs.readFileSync(path.join(__dirname, '../public', file), 'utf8');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const user = { id: 'one', name: 'Тест' };
const pair = { id: 'pair', members: [user] };
const state = (title) => Response.json({ pair, sections: { shopping: [{ id: 'a', title }] }, daily: {} });

function browser(t, fetch) {
  const { window } = new JSDOM(read('index.html'), {
    url: 'https://example.org/shopping', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  t.after(() => window.close());
  window.fetch = fetch;
  window.eval(read('app.js'));
  return window;
}

test('a cold start HTML page and 503 do not reset the session', async (t) => {
  let attempts = 0;
  const w = browser(t, async (url, opts) => {
    assert.equal(opts.credentials, 'same-origin');
    assert.equal(opts.method, 'GET');
    if (url === '/api/state') return state('Покупки после сна');
    attempts++;
    if (attempts === 1) return new Response('<html>starting</html>');
    if (attempts === 2) return Response.json({ error: {} }, { status: 503 });
    return Response.json({ user, pair });
  });
  await wait(50);
  assert.match(w.document.body.textContent, /Подключаемся автоматически/);
  await wait(3200);
  assert.equal(attempts, 3);
  assert.match(w.document.body.textContent, /Покупки после сна/);
  assert.equal(w.document.querySelector('[data-form="auth"]'), null);
});

test('returning to the foreground re-syncs the list after an offline interval', async (t) => {
  let title = 'Первая запись';
  const w = browser(t, async (url) => {
    if (url === '/api/auth/me') return Response.json({ user, pair });
    if (!title) throw new Error('offline');
    return state(title);
  });
  await wait(80);
  title = null;
  w.dispatchEvent(new w.Event('online'));
  await wait(300);
  assert.match(w.document.body.textContent, /Первая запись/);
  title = 'Новая запись';
  w.document.dispatchEvent(new w.Event('visibilitychange'));
  await wait(300);
  assert.match(w.document.body.textContent, /Новая запись/);
});

test('only an explicit authentication failure shows the login page, and POST is never retried', async (t) => {
  let writes = 0;
  const w = browser(t, async (url, opts) => {
    if (opts.method === 'POST') { writes++; throw new Error('offline'); }
    return Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  });
  await wait(80);
  const form = w.document.querySelector('[data-form="auth"]');
  assert.ok(form);
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(1100);
  assert.equal(writes, 1);
  assert.match(w.document.getElementById('form-error').textContent, /не подтвердил/);
});
