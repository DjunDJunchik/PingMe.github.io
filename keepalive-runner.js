'use strict';

// Сторожевой процесс: держит сервер включённым и поднимает его заново, если тот завершился.
// Запуск: npm run start:forever (или npm start, если включён в пакете как основной).

const path = require('node:path');
const { spawn } = require('node:child_process');
const { installProcessGuards } = require('./lib/keepalive');

const ENTRY = path.join(__dirname, 'server.js');
const BASE_DELAY_MS = Math.max(500, Number(process.env.RESTART_DELAY_MS) || 2000);
const MAX_DELAY_MS = 30000;
const STABLE_UPTIME_MS = 60000;

installProcessGuards();

let child = null;
let stopping = false;
let restarts = 0;
let rapidCrashes = 0;

function log(message) {
  console.log(`[pingme:supervisor] ${message}`);
}

function start() {
  const startedAt = Date.now();
  child = spawn(process.execPath, [ENTRY], {
    cwd: __dirname,
    env: process.env,
    stdio: 'inherit',
  });

  child.on('error', (error) => {
    log(`не удалось запустить сервер: ${error.message}`);
  });

  child.on('exit', (code, signal) => {
    child = null;
    if (stopping) {
      log('остановлен по сигналу, выходим');
      process.exit(0);
    }

    const lived = Date.now() - startedAt;
    restarts += 1;
    rapidCrashes = lived < STABLE_UPTIME_MS ? rapidCrashes + 1 : 0;
    const delay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.max(1, rapidCrashes));

    log(
      `сервер завершился (code=${code}, signal=${signal}) после ${Math.round(lived / 1000)} c — ` +
        `перезапуск #${restarts} через ${delay} мс`,
    );
    setTimeout(start, delay);
  });
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    stopping = true;
    if (child) child.kill(signal);
    else process.exit(0);
  });
}

log(`запускаю ${ENTRY}`);
start();
