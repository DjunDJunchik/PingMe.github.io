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
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { status: 'invalid' };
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
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, target);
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

    if (main.status === 'invalid') preserveCorrupt(file);

    const restored = restoreFromBackups();
    if (restored) {
      status.recoveredFromBackup = restored.source;
      status.loadState = 'recovered';
      return restored.db;
    }

    status.loadState = main.status === 'missing' ? 'empty' : 'lost';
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
    if (lastBackupDay === key) return;
    const target = path.join(backupDir, `pingme-${key}.json`);
    try {
      if (!fs.existsSync(target)) writeAtomic(target, serialized);
      lastBackupDay = key;
      status.lastBackupFile = target;
      pruneBackups();
    } catch (error) {
      if (typeof log.error === 'function') log.error('[pingme] не удалось сделать резервную копию:', error.message);
    }
  }

  function persist() {
    const serialized = JSON.stringify(db);
    writeAtomic(file, serialized);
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
      const result = fn(db);
      persist();
      return result;
    },
  };
}

module.exports = { createStore };
