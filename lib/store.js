'use strict';

const fs = require('node:fs');
const path = require('node:path');

const EMPTY_DB = () => ({ users: [], pairs: [], sessions: [], data: {} });
const BACKUP_DIR_NAME = 'backups';
const BACKUPS_KEPT = 14;
const BACKUP_NAME_RE = /^pingme-\d{4}-\d{2}-\d{2}\.json$/;

function normalizeDb(parsed) {
  return {
    users: Array.isArray(parsed && parsed.users) ? parsed.users : [],
    pairs: Array.isArray(parsed && parsed.pairs) ? parsed.pairs : [],
    sessions: Array.isArray(parsed && parsed.sessions) ? parsed.sessions : [],
    data: parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : {},
  };
}

function readJson(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return { status: 'missing' };
    return { status: 'unreadable', error };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.users) || !Array.isArray(parsed.pairs) ||
        !Array.isArray(parsed.sessions) || !parsed.data ||
        typeof parsed.data !== 'object' || Array.isArray(parsed.data)) return { status: 'invalid' };
    return { status: 'ok', db: normalizeDb(parsed) };
  } catch {
    return { status: 'invalid' };
  }
}

function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function writeAtomic(target, data) {
  const tmp = `${target}.${process.pid}.tmp`;
  try {
    const fd = fs.openSync(tmp, 'w', 0o600);
    try {
      fs.writeFileSync(fd, data);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmp, target);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch { /* сохраняем исходную ошибку */ }
    throw error;
  }
}

function createStore({ dir, log = console } = {}) {
  if (!dir) throw new Error('store: dir is required');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'pingme.json');
  const backupDir = path.join(dir, BACKUP_DIR_NAME);
  fs.mkdirSync(backupDir, { recursive: true });

  const status = {
    recoveredFromBackup: null,
    preservedCorruptFile: null,
    lastBackupFile: null,
    loadState: 'empty',
  };

  function listBackups() {
    try {
      return fs
        .readdirSync(backupDir)
        .filter((name) => BACKUP_NAME_RE.test(name))
        .sort()
        .reverse();
    } catch {
      return [];
    }
  }

  function restoreFromBackups() {
    for (const name of listBackups()) {
      const candidate = path.join(backupDir, name);
      const read = readJson(candidate);
      if (read.status === 'ok') return { db: read.db, source: candidate };
    }
    return null;
  }

  // Битый файл не удаляем и не затираем молча: откладываем в сторону как улику.
  function preserveCorrupt(original) {
    try {
      const target = `${original}.corrupt-${Date.now()}`;
      fs.renameSync(original, target);
      status.preservedCorruptFile = target;
      return target;
    } catch (error) {
      if (typeof log.error === 'function') log.error('[pingme] не удалось сохранить битый файл:', error.message);
      return null;
    }
  }

  function load() {
    const main = readJson(file);
    if (main.status === 'ok') {
      status.loadState = 'ok';
      return main.db;
    }

    if (main.status === 'unreadable') throw main.error;
    if (main.status === 'invalid' && !preserveCorrupt(file)) {
      throw new Error('Не удалось изолировать повреждённое хранилище');
    }

    const restored = restoreFromBackups();
    if (restored) {
      status.recoveredFromBackup = restored.source;
      status.loadState = 'recovered';
      return restored.db;
    }

    const damaged = fs.readdirSync(dir).some((name) => name.startsWith('pingme.json.corrupt-'));
    status.loadState = main.status === 'missing' && !damaged && !listBackups().length ? 'empty' : 'lost';
    return EMPTY_DB();
  }

  let db = load();
  let lastBackupDay = null;

  function pruneBackups() {
    for (const name of listBackups().slice(BACKUPS_KEPT)) {
      try {
        fs.rmSync(path.join(backupDir, name), { force: true });
      } catch {
        /* старую копию удалить не вышло — не беда */
      }
    }
  }

  function dailyBackup(serialized) {
    const key = dayKey();
    const target = path.join(backupDir, `pingme-${key}.json`);
    try {
      writeAtomic(target, serialized);
      if (lastBackupDay !== key) pruneBackups();
      lastBackupDay = key;
      status.lastBackupFile = target;
    } catch (error) {
      if (typeof log.error === 'function') log.error('[pingme] не удалось сделать резервную копию:', error.message);
    }
  }

  function persist(next = db) {
    const serialized = JSON.stringify(next);
    writeAtomic(file, serialized);
    db = next;
    dailyBackup(serialized);
    if (status.loadState === 'empty') status.loadState = 'ok';
  }

  // Восстановленные данные сразу закрепляем в основном файле.
  if (status.loadState === 'recovered') {
    try {
      persist();
    } catch (error) {
      if (typeof log.error === 'function') log.error('[pingme] восстановление не удалось записать:', error.message);
    }
  }

  return {
    file,
    backupDir,
    status,
    read: () => db,
    info() {
      let bytes = null;
      try {
        bytes = fs.statSync(file).size;
      } catch {
        bytes = null;
      }
      return {
        file,
        backupDir,
        exists: bytes !== null,
        bytes,
        backups: listBackups().length,
        loadState: status.loadState,
        recoveredFromBackup: status.recoveredFromBackup,
        preservedCorruptFile: status.preservedCorruptFile,
      };
    },
    tx(fn) {
      if (status.loadState === 'lost') throw new Error('Требуется восстановление данных');
      const next = structuredClone(db);
      const result = fn(next);
      persist(next);
      return result;
    },
  };
}

module.exports = { createStore };
