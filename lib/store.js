'use strict';

const fs = require('node:fs');
const path = require('node:path');

const EMPTY_DB = () => ({ users: [], pairs: [], sessions: [], data: {} });

function createStore({ dir }) {
  if (!dir) throw new Error('store: dir is required');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'pingme.json');
  let db = load();
  function load() {
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        pairs: Array.isArray(parsed.pairs) ? parsed.pairs : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        data: parsed.data && typeof parsed.data === 'object' ? parsed.data : {},
      };
    } catch {
      return EMPTY_DB();
    }
  }

  // Atomic write: a crash never leaves a half-written JSON file behind.
  function persist() {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, file);
  }

  return {
    file,
    read: () => db,
    tx(fn) {
      const result = fn(db);
      persist();
      return result;
    },
  };
}

module.exports = { createStore };
