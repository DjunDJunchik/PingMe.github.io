'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { createStore } = require('./lib/store');
const { createPostgresStore } = require('./lib/postgres');
const { hashPassword, verifyPassword, newSessionToken, hashToken } = require('./lib/auth');
const { startKeepAlive, installProcessGuards, listenWithRetry } = require('./lib/keepalive');
const {
  SECTION_NAMES,
  normalizeEmail,
  normalizeInviteCode,
  createInviteCode,
  validateRegistration,
  sanitizeItem,
  isValidDate,
  questionForDate,
  normalizeDock,
} = require('./lib/domain');

const PUBLIC_DIR = path.join(__dirname, 'public');
const COOKIE_NAME = 'pingme_sid';
const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_DAYS = (() => {
  const raw = Number(process.env.SESSION_TTL_DAYS);
  if (!Number.isFinite(raw) || raw < 1) return 365;
  return Math.min(Math.floor(raw), 3650);
})();
const SESSION_TTL_MS = SESSION_TTL_DAYS * DAY_MS;
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 128 * 1024;
const MAX_PAIR_MEMBERS = 2;
const KEEPALIVE_INTERVAL_MS = (() => {
  const raw = Number(process.env.KEEPALIVE_MS);
  if (!Number.isFinite(raw) || raw < 5000) return 120000;
  return Math.floor(raw);
})();

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;
const MEDIA_NAME_RE = /^[a-f0-9-]{16,}\.(png|jpg|webp)$/;
const IMAGE_TYPES = {
  'image/png': { ext: '.png', mediaType: 'image/png' },
  'image/jpeg': { ext: '.jpg', mediaType: 'image/jpeg' },
  'image/webp': { ext: '.webp', mediaType: 'image/webp' },
};

function parseImageDataUrl(value) {
  if (typeof value !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) return null;
  const type = IMAGE_TYPES[match[1]];
  if (!type) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) return null;
  return { type, buffer };
}

function matchesImage(buffer, type) {
  if (buffer.length < 12) return false;
  if (type.ext === '.png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (type.ext === '.jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  );
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function httpError(status, message, code) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function resolveDataDir(explicit) {
  if (explicit) return explicit;
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  try {
    fs.accessSync('/data', fs.constants.W_OK);
    return '/data';
  } catch {
    return path.join(__dirname, '.data');
  }
}

function emptyData() {
  const data = {};
  for (const section of SECTION_NAMES) data[section] = [];
  data.daily = {};
  return data;
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!name) continue;
    try { out[name] = decodeURIComponent(value); } catch { /* пропускаем испорченную cookie */ }
  }
  return out;
}

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "font-src 'self'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'self' https://vibecode.bitrix24.tech",
    ].join('; '),
  );
}

function sendJson(res, status, payload) {
  securityHeaders(res);
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(httpError(413, 'Слишком большой запрос', 'PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(httpError(400, 'Некорректный JSON', 'BAD_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isHttps(req) {
  return (
    req.socket.encrypted === true ||
    String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'
  );
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host === req.headers.host;
  } catch {
    return false;
  }
}

function createApp(options = {}) {
  const dataDir = resolveDataDir(options.dataDir);
  // Tests that specify a local directory never use a real DATABASE_URL.
  const connectionString = options.connectionString ?? (options.dataDir ? '' : process.env.DATABASE_URL);
  const remote = Boolean(connectionString || options.pool);
  if (!remote && !options.dataDir && process.env.RENDER === 'true') {
    throw new Error('На Render для PingMe требуется DATABASE_URL. Запуск с временной базой остановлен.');
  }
  const store = remote
    ? createPostgresStore({ connectionString, importDir: options.importDir || process.env.PINGME_IMPORT_DIR, pool: options.pool })
    : createStore({ dir: dataDir });
  if (store.status?.loadState === 'lost') throw new Error('Хранилище повреждено. Восстановите резервную копию.');
  const mediaDir = path.join(dataDir, 'media');
  if (!remote) fs.mkdirSync(mediaDir, { recursive: true });
  const subscribers = new Map();
  const authAttempts = new Map();

  function pruneSessions(db) {
    const now = Date.now();
    if (db.sessions.some((s) => s.expiresAt <= now)) {
      db.sessions = db.sessions.filter((s) => s.expiresAt > now);
    }
  }

  function readSession(req) {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (!token) return null;
    const db = store.read();
    pruneSessions(db);
    const tokenHash = hashToken(token);
    const session = db.sessions.find((s) => s.tokenHash === tokenHash);
    if (!session) return null;
    const user = db.users.find((u) => u.id === session.userId);
    if (!user) return null;
    const pair = user.pairId ? db.pairs.find((p) => p.id === user.pairId) || null : null;
    return { token, session, user, pair };
  }

  function requireSession(req) {
    const session = readSession(req);
    if (!session) throw httpError(401, 'Нужно войти в приложение', 'UNAUTHORIZED');
    return session;
  }

  function requirePair(req) {
    const session = requireSession(req);
    if (!session.pair) {
      throw httpError(403, 'Сначала создайте пару или присоединитесь по коду', 'NO_PAIR');
    }
    return session;
  }

  function publicUser(user) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar || null,
      pairId: user.pairId || null,
      dock: normalizeDock(user.dock),
    };
  }

  function publicPair(pair) {
    if (!pair) return null;
    const db = store.read();
    const members = pair.memberIds
      .map((id) => db.users.find((u) => u.id === id))
      .filter(Boolean)
      .map((u) => ({ id: u.id, name: u.name, avatar: u.avatar || null }));
    return {
      id: pair.id,
      createdAt: pair.createdAt,
      members,
      inviteCode: pair.inviteCode || null,
      inviteExpiresAt: pair.inviteCode ? pair.inviteCodeExpiresAt : null,
    };
  }

  async function issueSession(req, res, userId, registration) {
    const token = newSessionToken();
    await store.tx((db) => {
      if (registration) {
        if (db.users.some((u) => u.email === registration.email)) {
          throw httpError(409, 'Такая почта уже зарегистрирована', 'EMAIL_TAKEN');
        }
        db.users.push(registration);
      }
      pruneSessions(db);
      db.sessions.push({
        tokenHash: hashToken(token),
        userId,
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
    });
    const parts = [
      `${COOKIE_NAME}=${token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    ];
    if (isHttps(req)) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function rateLimited(req) {
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = authAttempts.get(ip);
    if (!record || record.resetAt <= now) {
      authAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
      return false;
    }
    record.count += 1;
    return record.count > 20;
  }

  function resetAttempts(req) {
    const ip = req.socket.remoteAddress || 'unknown';
    authAttempts.delete(ip);
  }

  async function renewSession(req, res, session) {
    const now = Date.now();
    if (session.session.expiresAt - now > SESSION_TTL_MS / 2) return;
    await store.tx((db) => {
      const row = db.sessions.find((s) => s.tokenHash === session.session.tokenHash);
      if (row) row.expiresAt = now + SESSION_TTL_MS;
    });
    const parts = [
      `${COOKIE_NAME}=${session.token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    ];
    if (isHttps(req)) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  async function ensurePairData(pairId) {
    const missing = (row) =>
      !row ||
      SECTION_NAMES.some((section) => !Array.isArray(row[section])) ||
      !row.daily ||
      typeof row.daily !== 'object';
    if (missing(store.read().data[pairId])) {
      await store.tx((inner) => {
        const row = inner.data[pairId] || (inner.data[pairId] = emptyData());
        for (const section of SECTION_NAMES) {
          if (!Array.isArray(row[section])) row[section] = [];
        }
        if (!row.daily || typeof row.daily !== 'object') row.daily = {};
      });
    }
    return store.read().data[pairId];
  }

  function broadcast(pairId, payload) {
    const listeners = subscribers.get(pairId);
    if (!listeners || listeners.size === 0) return;
    const chunk = `event: change\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of listeners) {
      try {
        res.write(chunk);
      } catch {
        listeners.delete(res);
      }
    }
  }

  function dailyView(pairId) {
    const db = store.read();
    const data = db.data[pairId] || { daily: {} };
    const daily = {};
    for (const [date, entry] of Object.entries(data.daily || {})) {
      daily[date] = {
        date,
        question: entry.question || questionForDate(date),
        custom: Boolean(entry.question),
        answers: (entry.answers || []).map((answer) => {
          const user = db.users.find((u) => u.id === answer.userId);
          return { userId: answer.userId, name: user ? user.name : 'Партнёр', text: answer.text, at: answer.at };
        }),
      };
    }
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate(),
    ).padStart(2, '0')}`;
    if (!daily[todayKey]) {
      daily[todayKey] = {
        date: todayKey,
        question: questionForDate(todayKey),
        custom: false,
        answers: [],
      };
    }
    return daily;
  }

  function serveStatic(res, pathname) {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      decoded = null;
    }
    if (!decoded || decoded.includes('\0')) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad request');
      return;
    }
    const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, relative);
    const inside = path.relative(PUBLIC_DIR, resolved);
    if (inside.startsWith('..') || path.isAbsolute(inside)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    let filePath = resolved;
    try {
      if (!fs.statSync(filePath).isFile()) filePath = path.join(PUBLIC_DIR, 'index.html');
    } catch {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      securityHeaders(res);
      const ext = path.extname(filePath).toLowerCase();
      const freshCodes = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.webmanifest';
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': data.length,
        'Cache-Control': freshCodes ? 'no-cache' : 'public, max-age=86400',
      });
      res.end(data);
    });
  }

  async function serveMedia(res, pathname) {
    const name = pathname.slice('/media/'.length);
    if (!MEDIA_NAME_RE.test(name)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const filePath = path.join(mediaDir, name);
    const inside = path.relative(mediaDir, filePath);
    if (inside.startsWith('..') || path.isAbsolute(inside)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(name);
    const type = ext === '.png' ? 'image/png' : ext === '.jpg' ? 'image/jpeg' : 'image/webp';
    const data = remote ? await store.getMedia(name) : await fs.promises.readFile(filePath).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!data) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    securityHeaders(res);
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': data.length,
      'Cache-Control': 'private, max-age=86400',
    });
    res.end(data);
  }

  function handleEvents(req, res) {
    const session = requirePair(req);
    securityHeaders(res);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`event: ready\ndata: {"pairId":${JSON.stringify(session.pair.id)}}\n\n`);
    let listeners = subscribers.get(session.pair.id);
    if (!listeners) {
      listeners = new Set();
      subscribers.set(session.pair.id, listeners);
    }
    listeners.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);
    // Не unref: открытый поток событий должен сам удерживать процесс живым.
    req.on('close', () => {
      clearInterval(heartbeat);
      listeners.delete(res);
      if (listeners.size === 0) subscribers.delete(session.pair.id);
    });
  }

  async function handleAuth(req, res, method, pathname) {
    if (pathname === '/api/auth/register' && method === 'POST') {
      if (rateLimited(req)) throw httpError(429, 'Слишком много попыток. Попробуйте позже.', 'RATE_LIMITED');
      const checked = validateRegistration(await readBody(req));
      if (!checked.ok) throw httpError(400, checked.errors[0].message, 'VALIDATION');
      const db = store.read();
      if (db.users.some((u) => u.email === checked.value.email)) {
        throw httpError(409, 'Такая почта уже зарегистрирована', 'EMAIL_TAKEN');
      }
      const user = {
        id: crypto.randomUUID(),
        email: checked.value.email,
        name: checked.value.name,
        passwordHash: hashPassword(checked.value.password),
        pairId: null,
        createdAt: Date.now(),
      };
      await issueSession(req, res, user.id, user);
      return sendJson(res, 201, { user: publicUser(user) });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      if (rateLimited(req)) throw httpError(429, 'Слишком много попыток. Попробуйте позже.', 'RATE_LIMITED');
      const body = await readBody(req);
      const email = normalizeEmail(body.email);
      const password = typeof body.password === 'string' ? body.password : '';
      const user = store.read().users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        throw httpError(401, 'Неверная почта или пароль', 'BAD_CREDENTIALS');
      }
      resetAttempts(req);
      await issueSession(req, res, user.id);
      return sendJson(res, 200, { user: publicUser(user) });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
      if (token) {
        const tokenHash = hashToken(token);
        await store.tx((db) => {
          db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
        });
      }
      res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const session = readSession(req);
      if (!session) throw httpError(401, 'Нужно войти в приложение', 'UNAUTHORIZED');
      await renewSession(req, res, session);
      return sendJson(res, 200, {
        user: publicUser(session.user),
        pair: publicPair(session.pair),
      });
    }

    if (pathname === '/api/settings/dock' && method === 'PUT') {
      const session = requireSession(req);
      const body = await readBody(req);
      const dock = normalizeDock(body.dock);
      await store.tx((db) => {
        const user = db.users.find((row) => row.id === session.user.id);
        if (user) user.dock = dock;
      });
      return sendJson(res, 200, { dock });
    }

    if (pathname === '/api/profile/avatar' && method === 'POST') {
      const session = requireSession(req);
      const body = await readBody(req, MAX_AVATAR_BYTES * 2);
      const parsed = parseImageDataUrl(body.dataUrl);
      if (!parsed || !matchesImage(parsed.buffer, parsed.type)) {
        throw httpError(400, 'Подойдёт фото в формате PNG, JPEG или WebP', 'UNSUPPORTED_IMAGE');
      }
      if (parsed.buffer.length > MAX_AVATAR_BYTES) {
        throw httpError(413, 'Фото больше 4 МБ — выберите поменьше', 'PAYLOAD_TOO_LARGE');
      }
      const fileName = `${crypto.randomUUID()}${parsed.type.ext}`;
      if (!remote) fs.writeFileSync(path.join(mediaDir, fileName), parsed.buffer, { mode: 0o600 });
      const avatarUrl = '/media/' + fileName;
      let previous;
      try {
        previous = await store.tx((db) => {
          const user = db.users.find((row) => row.id === session.user.id);
          if (!user) throw httpError(401, 'Профиль не найден', 'UNAUTHORIZED');
          const old = user.avatar;
          user.avatar = avatarUrl;
          return old;
        }, { name: fileName, bytes: parsed.buffer });
      } catch (error) {
        if (!remote) fs.rm(path.join(mediaDir, fileName), { force: true }, () => {});
        throw error;
      }
      if (!remote && previous?.startsWith('/media/') && MEDIA_NAME_RE.test(previous.slice(7))) {
        fs.rm(path.join(mediaDir, previous.slice(7)), { force: true }, () => {});
      }
      if (session.pair) broadcast(session.pair.id, { section: 'profile', action: 'avatar' });
      const fresh = store.read().users.find((row) => row.id === session.user.id);
      return sendJson(res, 200, { user: publicUser(fresh) });
    }

    throw httpError(404, 'Не найдено', 'NOT_FOUND');
  }

  async function handlePair(req, res, method, pathname) {
    if (pathname === '/api/pair' && method === 'POST') {
      const session = requireSession(req);
      if (session.user.pairId) throw httpError(409, 'Вы уже в паре', 'ALREADY_PAIRED');
      const now = Date.now();
      const pair = {
        id: crypto.randomUUID(),
        memberIds: [session.user.id],
        inviteCode: createInviteCode(),
        inviteCodeExpiresAt: now + INVITE_TTL_MS,
        createdAt: now,
      };
      await store.tx((db) => {
        const user = db.users.find((u) => u.id === session.user.id);
        if (!user || user.pairId) throw httpError(409, 'Вы уже в паре', 'ALREADY_PAIRED');
        db.pairs.push(pair);
        user.pairId = pair.id;
        db.data[pair.id] = db.data[pair.id] || emptyData();
      });
      return sendJson(res, 201, { pair: publicPair(pair) });
    }

    if (pathname === '/api/pair/join' && method === 'POST') {
      if (rateLimited(req)) throw httpError(429, 'Слишком много попыток. Попробуйте позже.', 'RATE_LIMITED');
      const session = requireSession(req);
      if (session.user.pairId) throw httpError(409, 'Вы уже в паре', 'ALREADY_PAIRED');
      const body = await readBody(req);
      const code = normalizeInviteCode(body.code);
      if (!code) throw httpError(400, 'Введите код приглашения', 'VALIDATION');
      const now = Date.now();
      const candidate = store
        .read()
        .pairs.find(
          (p) =>
            p.inviteCode === code &&
            p.inviteCodeExpiresAt &&
            p.inviteCodeExpiresAt > now &&
            p.memberIds.length < MAX_PAIR_MEMBERS,
        );
      if (!candidate) throw httpError(400, 'Код не подходит или уже использован', 'INVALID_CODE');
      let joinedId = null;
      await store.tx((db) => {
        const pair = db.pairs.find((p) => p.id === candidate.id);
        if (!pair || pair.inviteCode !== code || pair.inviteCodeExpiresAt <= Date.now() ||
            pair.memberIds.length >= MAX_PAIR_MEMBERS) {
          throw httpError(400, 'Код не подходит или уже использован', 'INVALID_CODE');
        }
        pair.memberIds.push(session.user.id);
        pair.inviteCode = null;
        pair.inviteCodeExpiresAt = null;
        const user = db.users.find((u) => u.id === session.user.id);
        if (!user || user.pairId) throw httpError(409, 'Вы уже в паре', 'ALREADY_PAIRED');
        user.pairId = pair.id;
        db.data[pair.id] = db.data[pair.id] || emptyData();
        joinedId = pair.id;
      });
      const pair = store.read().pairs.find((p) => p.id === joinedId);
      broadcast(joinedId, { section: 'pair', action: 'joined' });
      return sendJson(res, 200, { pair: publicPair(pair) });
    }

    throw httpError(404, 'Не найдено', 'NOT_FOUND');
  }

  async function handleState(req, res, method, pathname) {
    if (pathname === '/api/state' && method === 'GET') {
      const session = requirePair(req);
      await renewSession(req, res, session);
      const data = await ensurePairData(session.pair.id);
      const sections = {};
      for (const section of SECTION_NAMES) sections[section] = data[section] || [];
      return sendJson(res, 200, {
        pair: publicPair(session.pair),
        sections,
        daily: dailyView(session.pair.id),
      });
    }

    if (pathname.startsWith('/api/state/')) {
      const parts = pathname.split('/').filter(Boolean);
      const section = parts[2];
      const itemId = parts[3];
      if (!SECTION_NAMES.includes(section)) throw httpError(404, 'Неизвестный раздел', 'NOT_FOUND');

      if (method === 'POST' && !itemId) {
        const session = requirePair(req);
        const checked = sanitizeItem(section, await readBody(req));
        if (!checked.ok) throw httpError(400, checked.errors[0].message, 'VALIDATION');
        const now = Date.now();
        const item = {
          id: crypto.randomUUID(),
          ...checked.value,
          ...(section === 'wishes' ? { comments: [] } : {}),
          authorId: session.user.id,
          createdAt: now,
          updatedAt: now,
        };
        await store.tx((db) => {
          const data = db.data[session.pair.id] || (db.data[session.pair.id] = emptyData());
          if (!Array.isArray(data[section])) data[section] = [];
          data[section].unshift(item);
        });
        broadcast(session.pair.id, { section, action: 'create', id: item.id });
        return sendJson(res, 201, { item });
      }

      if (section === 'wishes' && itemId && parts[4] === 'comments' && method === 'POST') {
        const session = requirePair(req);
        const body = await readBody(req);
        const text = String(body.text ?? '').trim();
        if (text.length < 1 || text.length > 600) {
          throw httpError(400, 'Комментарий должен быть от 1 до 600 символов', 'VALIDATION');
        }
        const comment = { id: crypto.randomUUID(), userId: session.user.id, text, at: Date.now() };
        await store.tx((db) => {
          const data = db.data[session.pair.id];
          const item = data ? data.wishes.find((row) => row.id === itemId) : null;
          if (!item) throw httpError(404, 'Предложение не найдено', 'NOT_FOUND');
          item.comments = Array.isArray(item.comments) ? item.comments : [];
          item.comments.push(comment);
        });
        broadcast(session.pair.id, { section: 'wishes', action: 'comment', id: itemId });
        return sendJson(res, 200, { comment });
      }

      if (method === 'PATCH' && itemId) {
        const session = requirePair(req);
        const checked = sanitizeItem(section, await readBody(req), { partial: true });
        if (!checked.ok) throw httpError(400, checked.errors[0].message, 'VALIDATION');
        const updated = await store.tx((db) => {
          const data = db.data[session.pair.id];
          const item = data ? data[section].find((row) => row.id === itemId) : null;
          if (!item) throw httpError(404, 'Запись не найдена', 'NOT_FOUND');
          Object.assign(item, checked.value, { updatedAt: Date.now() });
          return { ...item };
        });
        broadcast(session.pair.id, { section, action: 'update', id: itemId });
        return sendJson(res, 200, { item: updated });
      }

      if (method === 'DELETE' && itemId) {
        const session = requirePair(req);
        await store.tx((db) => {
          const data = db.data[session.pair.id];
          const list = data ? data[section] : null;
          if (!list) throw httpError(404, 'Запись не найдена', 'NOT_FOUND');
          const index = list.findIndex((row) => row.id === itemId);
          if (index < 0) throw httpError(404, 'Запись не найдена', 'NOT_FOUND');
          list.splice(index, 1);
        });
        broadcast(session.pair.id, { section, action: 'delete', id: itemId });
        return sendJson(res, 200, { ok: true });
      }
    }

    throw httpError(404, 'Не найдено', 'NOT_FOUND');
  }

  async function handleDaily(req, res, method, pathname) {
    if (pathname === '/api/daily' && method === 'POST') {
      const session = requirePair(req);
      const body = await readBody(req);
      if (typeof body.date !== 'string' || !isValidDate(body.date)) {
        throw httpError(400, 'Укажите дату', 'VALIDATION');
      }
      const question = String(body.question ?? '').trim();
      if (question.length < 3 || question.length > 300) {
        throw httpError(400, 'Вопрос должен быть от 3 до 300 символов', 'VALIDATION');
      }
      await store.tx((db) => {
        const data = db.data[session.pair.id] || (db.data[session.pair.id] = emptyData());
        const entry = data.daily[body.date] || { answers: [] };
        entry.question = question;
        entry.questionBy = session.user.id;
        data.daily[body.date] = entry;
      });
      broadcast(session.pair.id, { section: 'daily', action: 'question', date: body.date });
      return sendJson(res, 200, { daily: dailyView(session.pair.id)[body.date] });
    }

    if (pathname === '/api/daily/answer' && method === 'POST') {
      const session = requirePair(req);
      const body = await readBody(req);
      if (typeof body.date !== 'string' || !isValidDate(body.date)) {
        throw httpError(400, 'Укажите дату', 'VALIDATION');
      }
      const text = String(body.text ?? '').trim();
      if (text.length < 1 || text.length > 1000) {
        throw httpError(400, 'Ответ должен быть от 1 до 1000 символов', 'VALIDATION');
      }
      await store.tx((db) => {
        const data = db.data[session.pair.id] || (db.data[session.pair.id] = emptyData());
        const entry = data.daily[body.date] || { answers: [] };
        entry.answers = (entry.answers || []).filter((answer) => answer.userId !== session.user.id);
        entry.answers.push({ userId: session.user.id, text, at: Date.now() });
        data.daily[body.date] = entry;
      });
      broadcast(session.pair.id, { section: 'daily', action: 'answer', date: body.date });
      return sendJson(res, 200, { daily: dailyView(session.pair.id)[body.date] });
    }

    throw httpError(404, 'Не найдено', 'NOT_FOUND');
  }

  async function handleApi(req, res, method, pathname) {
    if (pathname === '/api/health') {
      if (remote) {
        const ok = await store.check().catch(() => false);
        return sendJson(res, ok ? 200 : 503, {
          ok, storage: 'postgres', uptimeSec: Math.round(process.uptime()),
          startedAt: new Date(Date.now() - Math.round(process.uptime() * 1000)).toISOString(),
        });
      }
      const db = store.read();
      return sendJson(res, 200, {
        ok: true,
        uptimeSec: Math.round(process.uptime()),
        startedAt: new Date(Date.now() - Math.round(process.uptime() * 1000)).toISOString(),
        dataDir,
        storage: store.info(),
        counts: { users: db.users.length, pairs: db.pairs.length, sessions: db.sessions.length },
      });
    }
    if (pathname.startsWith('/api/auth/')) return handleAuth(req, res, method, pathname);
    if (pathname.startsWith('/api/settings/')) return handleAuth(req, res, method, pathname);
    if (pathname.startsWith('/api/profile/')) return handleAuth(req, res, method, pathname);
    if (pathname.startsWith('/api/pair')) return handlePair(req, res, method, pathname);
    if (pathname === '/api/events' && method === 'GET') return handleEvents(req, res);
    if (pathname.startsWith('/api/state')) return handleState(req, res, method, pathname);
    if (pathname.startsWith('/api/daily')) return handleDaily(req, res, method, pathname);
    throw httpError(404, 'Не найдено', 'NOT_FOUND');
  }

  async function handle(req, res) {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const method = req.method || 'GET';

    if (pathname.startsWith('/api/')) {
      if (method !== 'GET' && method !== 'HEAD' && !originAllowed(req)) {
        throw httpError(403, 'Запрос отклонён', 'FOREIGN_ORIGIN');
      }
      const execute = () => handleApi(req, res, method, pathname);
      return remote && pathname !== '/api/health' ? store.run(execute) : execute();
    }

    if (method !== 'GET' && method !== 'HEAD') throw httpError(405, 'Метод не поддерживается');
    if (pathname.startsWith('/media/')) return serveMedia(res, pathname);
    // Старые вкладки и ярлыки запрашивают значок по адресу прежнего шлюза.
    return serveStatic(res, pathname === '/_gw/icon' ? '/apple-touch-icon.png' : pathname);
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      const status = error && error.status ? error.status : 500;
      if (status >= 500) console.error('[pingme] request failed', error?.code || 'SERVER_ERROR');
      if (res.headersSent) {
        res.end();
        return;
      }
      sendJson(res, status, {
        error: {
          code: status >= 500 ? 'SERVER_ERROR' : (error.code || 'REQUEST_ERROR'),
          message:
            status >= 500 ? 'Что-то пошло не так. Попробуйте ещё раз.' : String(error.message || 'Ошибка'),
        },
      });
    });
  });

  // Битая от клиента посылка не должна ронять процесс.
  server.on('clientError', (error, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    else socket.destroy();
  });

  return { server, store, dataDir, remote };
}

module.exports = { createApp };

if (require.main === module) {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';

  installProcessGuards();

  (async function boot() {
    if (app.remote) {
      try {
        await app.store.init();
      } catch (error) {
        console.error('[pingme] Не удалось открыть PostgreSQL', error.code || 'DB_INIT_FAILED');
        await app.store.close();
        process.exitCode = 1;
        return;
      }
    }
    for (;;) {
      try {
        const address = await listenWithRetry(app.server, port, { host });
        const actualPort = address && typeof address === 'object' ? address.port : port;
        if (app.remote) {
          console.log('[pingme] listening on ' + actualPort + ', storage: postgres');
          return;
        }
        console.log(`[pingme] listening on ${actualPort}, data dir: ${app.dataDir}`);
        const storage = app.store.info();
        const db = app.store.read();
        console.log(
          `[pingme] storage: ${storage.file} (${storage.exists ? `${storage.bytes} B` : 'нет файла'}), ` +
            `копий: ${storage.backups}, состояние: ${storage.loadState}, ` +
            `пользователей: ${db.users.length}, пар: ${db.pairs.length}, сессий: ${db.sessions.length}`,
        );
        if (storage.recoveredFromBackup) {
          console.warn(`[pingme] данные восстановлены из копии: ${storage.recoveredFromBackup}`);
        }
        if (storage.preservedCorruptFile) {
          console.warn(`[pingme] битый файл сохранён как ${storage.preservedCorruptFile}`);
        }

        const urls = [`http://127.0.0.1:${actualPort}/api/health`];
        const external = String(process.env.KEEPALIVE_URL || '').trim();
        if (external) urls.push(external);
        startKeepAlive({ urls, intervalMs: KEEPALIVE_INTERVAL_MS });
        console.log(
          `[pingme] keep-alive: ${urls.join(', ')} каждые ${Math.round(KEEPALIVE_INTERVAL_MS / 1000)} c`,
        );
        return;
      } catch (error) {
        console.error(
          `[pingme] не удалось поднять сервер на порту ${port} (${(error && error.code) || error.message}) — повтор через 30 c`,
        );
        await new Promise((resolve) => setTimeout(resolve, 30000));
      }
    }
  })();
}
