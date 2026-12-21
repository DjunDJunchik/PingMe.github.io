const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { pingUrl, startKeepAlive, listenWithRetry, installProcessGuards, sleep } = require('../lib/keepalive');
const { createApp } = require('../server');

function startTarget(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}/info`,
        port,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test('pingUrl reports a reachable endpoint as ok', async () => {
  const target = await startTarget((req, res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('ok');
  });
  try {
    const result = await pingUrl(target.url, 2000);
    assert.equal(result.ok, true);
    assert.equal(result.status, 200);
  } finally {
    await target.close();
  }
});

test('pingUrl reports a server error and an unreachable host as failures', async () => {
  const broken = await startTarget((req, res) => {
    res.writeHead(500);
    res.end('boom');
  });
  try {
    const result = await pingUrl(broken.url, 2000);
    assert.equal(result.ok, false);
    assert.equal(result.status, 500);
  } finally {
    await broken.close();
  }

  const closed = await startTarget((req, res) => res.end('x'));
  await closed.close();
  const dead = await pingUrl(closed.url, 1000);
  assert.equal(dead.ok, false);
  assert.ok(dead.error);
});

test('startKeepAlive pings repeatedly and stops cleanly', async () => {
  let hits = 0;
  const target = await startTarget((req, res) => {
    hits += 1;
    res.writeHead(200);
    res.end('ok');
  });

  const keepAlive = startKeepAlive({
    urls: [target.url],
    intervalMs: 50,
    timeoutMs: 2000,
    log: { warn() {} },
  });
  try {
    await sleep(400);
    keepAlive.stop();
    const seen = hits;
    assert.ok(seen >= 2, `ожидалось несколько пингов, получено ${seen}`);
    assert.ok(keepAlive.state.ticks >= 2);
    await sleep(200);
    assert.equal(hits, seen, 'после stop() новых пингов быть не должно');
  } finally {
    keepAlive.stop();
    await target.close();
  }
});

test('listenWithRetry waits for a busy port instead of failing the process', async () => {
  const blocker = await startTarget((req, res) => res.end('busy'));
  const app = createApp({ dataDir: `${process.env.TEMP || '/tmp'}/pingme-keepalive-${Date.now()}` });

  const pending = listenWithRetry(app.server, blocker.port, { delayMs: 100 });
  await sleep(250);
  await blocker.close();

  await pending;
  try {
    const port = app.server.address().port;
    assert.equal(port, blocker.port);
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
});

test('installProcessGuards adds and removes its handlers', () => {
  const before = process.listenerCount('uncaughtException');
  const beforeRejection = process.listenerCount('unhandledRejection');

  const remove = installProcessGuards({ log: { error() {} } });
  assert.equal(process.listenerCount('uncaughtException'), before + 1);
  assert.equal(process.listenerCount('unhandledRejection'), beforeRejection + 1);

  remove();
  assert.equal(process.listenerCount('uncaughtException'), before);
  assert.equal(process.listenerCount('unhandledRejection'), beforeRejection);
});

test('health endpoint reports uptime so keep-alive clients see the live process', async () => {
  const app = createApp({ dataDir: `${process.env.TEMP || '/tmp'}/pingme-health-${Date.now()}` });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(typeof body.uptimeSec, 'number');
    assert.ok(body.uptimeSec >= 0);
    assert.ok(!Number.isNaN(Date.parse(body.startedAt)));
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
});
