'use strict';

const http = require('node:http');

const DEFAULT_PING_INTERVAL_MS = 120000;
const DEFAULT_PING_TIMEOUT_MS = 10000;
const MIN_PING_INTERVAL_MS = 50;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Один лёгкий GET без пула соединений: пинг не должен держать лишние сокеты.
function pingUrl(url, timeoutMs = DEFAULT_PING_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve({ url, ms: Date.now() - started, ...result });
    };

    let request;
    try {
      request = http.get(url, { agent: false, headers: { 'user-agent': 'pingme-keepalive' } }, (res) => {
        res.resume();
        res.on('end', () => finish({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode }));
        res.on('error', (error) => finish({ ok: false, status: res.statusCode || null, error: error.message }));
      });
    } catch (error) {
      finish({ ok: false, status: null, error: error.message });
      return;
    }

    request.setTimeout(Math.max(1000, timeoutMs), () => {
      finish({ ok: false, status: null, error: 'timeout' });
      request.destroy();
    });
    request.on('error', (error) => finish({ ok: false, status: null, error: error.message }));
  });
}

// Держит процесс и внешний хостинг «живыми»: раз в intervalMs дёргает /api/health
// и, если задан KEEPALIVE_URL, публичный адрес приложения.
function startKeepAlive(options = {}) {
  const urls = (Array.isArray(options.urls) ? options.urls : [])
    .filter((url) => typeof url === 'string' && url.trim())
    .map((url) => url.trim());
  const intervalMs = Math.max(MIN_PING_INTERVAL_MS, Number(options.intervalMs) || DEFAULT_PING_INTERVAL_MS);
  const timeoutMs = Math.max(1000, Number(options.timeoutMs) || DEFAULT_PING_TIMEOUT_MS);
  const log = options.log || console;

  const state = { stopped: false, timer: null, ticks: 0, failures: 0, lastRunAt: null, lastResults: [] };

  async function tick() {
    state.timer = null;
    if (state.stopped) return;
    state.ticks += 1;
    state.lastRunAt = Date.now();
    const results = [];
    for (const url of urls) {
      const result = await pingUrl(url, timeoutMs);
      results.push(result);
      if (!result.ok) {
        state.failures += 1;
        if (typeof log.warn === 'function') {
          log.warn(`[pingme] keep-alive ${url}: ${result.error || `HTTP ${result.status}`}`);
        }
      }
    }
    state.lastResults = results;
    if (!state.stopped) state.timer = setTimeout(tick, intervalMs);
  }

  function stop() {
    state.stopped = true;
    if (state.timer) {
      clearTimeout(state.timer);
      state.timer = null;
    }
  }

  if (urls.length && !state.stopped) {
    state.timer = setTimeout(tick, Math.min(1000, intervalMs));
  }

  return { stop, tick, state };
}

// Сервер не должен падать от одной необработанной ошибки: пишем в лог и живём дальше.
function installProcessGuards(options = {}) {
  const log = options.log || console;
  const describe = (error) => (error && (error.stack || error.message)) || String(error);

  const onUncaught = (error) => {
    if (typeof log.error === 'function') log.error('[pingme] uncaughtException:', describe(error));
  };
  const onRejection = (reason) => {
    if (typeof log.error === 'function') log.error('[pingme] unhandledRejection:', describe(reason));
  };

  process.on('uncaughtException', onUncaught);
  process.on('unhandledRejection', onRejection);

  return function removeGuards() {
    process.off('uncaughtException', onUncaught);
    process.off('unhandledRejection', onRejection);
  };
}

function listenOnce(server, port, host) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve(server.address());
    };
    server.once('error', onError);
    server.once('listening', onListening);
    if (host) server.listen(port, host);
    else server.listen(port);
  });
}

const RETRYABLE_LISTEN_CODES = new Set(['EADDRINUSE', 'EAGAIN']);

// Порт может быть ещё занят прошлым процессом — не выходим, а ждём и пробуем снова.
async function listenWithRetry(server, port, options = {}) {
  const host = options.host;
  const retries = Number.isFinite(options.retries) ? Number(options.retries) : Infinity;
  const delayMs = Math.max(10, Number(options.delayMs) || 3000);
  const log = options.log || console;

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await listenOnce(server, port, host);
    } catch (error) {
      const retryable = error && RETRYABLE_LISTEN_CODES.has(error.code);
      if (!retryable || attempt > retries) throw error;
      if (typeof log.warn === 'function') {
        log.warn(`[pingme] порт ${port} занят (${error.code}), попытка ${attempt} — повтор через ${delayMs} мс`);
      }
      await sleep(delayMs);
    }
  }
}

module.exports = {
  pingUrl,
  startKeepAlive,
  installProcessGuards,
  listenWithRetry,
  sleep,
};
