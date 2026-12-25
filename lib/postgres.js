'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('node:fs');
const path = require('node:path');
const { createStore } = require('./store');

const filePattern = /^[a-f0-9-]{16,}\.(jpg|webp|png)$/;
const select = 'SELECT body FROM pingme_state WHERE id = 1';

function validate(data) {
  if (!Array.isArray(data?.users) || !Array.isArray(data.pairs) ||
      !Array.isArray(data.sessions) || !data.data || typeof data.data !== 'object' ||
      Array.isArray(data.data)) throw new Error('Invalid PingMe state');
  return data;
}

// One small document for this two-person app. The row lock also protects
// concurrent writes from two different server processes during a rollout.
function createPostgresStore({ connectionString, importDir, pool }) {
  if (!pool) {
    const { Pool } = require('pg');
    pool = new Pool({ connectionString, max: 4, connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000, query_timeout: 15000, enableChannelBinding: true });
    pool.on('error', () => console.error('[pingme] Database connection interrupted'));
  }
  const context = new AsyncLocalStorage();

  async function transaction(fn) {
    const client = await pool.connect();
    let broken = false;
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { broken = true; }
      throw error;
    } finally {
      client.release(broken);
    }
  }

  async function init() {
    // Existing deployments need no DDL on ordinary cold starts.
    const tables = (await pool.query(`SELECT to_regclass('pingme_state') AS state,
        to_regclass('pingme_media') AS media, to_regclass('pingme_backups') AS backups`)).rows[0];
    if (tables.state && tables.media && tables.backups) {
      const row = (await pool.query(select)).rows[0];
      validate(row?.body);
      return;
    }
    await transaction(async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(681473021)');
      await client.query('CREATE TABLE IF NOT EXISTS pingme_state (id smallint PRIMARY KEY CHECK (id=1), body jsonb NOT NULL)');
      await client.query('CREATE TABLE IF NOT EXISTS pingme_media (name text PRIMARY KEY, bytes bytea NOT NULL)');
      await client.query('CREATE TABLE IF NOT EXISTS pingme_backups (day date PRIMARY KEY, body jsonb NOT NULL)');
      const existing = (await client.query(select)).rows[0];
      if (existing) {
        validate(existing.body);
        return;
      }
      const hasBackups = (await client.query('SELECT 1 FROM pingme_backups LIMIT 1')).rows.length;
      if (hasBackups) throw new Error('Restore PingMe state from a backup first');
      let db = { users: [], pairs: [], sessions: [], data: {} };
      // Only import an explicitly selected local store, once, into a new database.
      if (importDir) {
        if (!fs.existsSync(path.join(importDir, 'pingme.json'))) throw new Error('Missing import file');
        const source = createStore({ dir: importDir });
        if (source.status.loadState !== 'ok') throw new Error('Check the import file before migration');
        db = validate(source.read());
        for (const user of db.users) {
          if (!user.avatar?.startsWith('/media/')) continue;
          const name = user.avatar.slice(7);
          if (!filePattern.test(name)) throw new Error('Invalid avatar filename');
          const bytes = fs.readFileSync(path.join(importDir, 'media', name));
          await client.query('INSERT INTO pingme_media(name,bytes) VALUES ($1,$2)', [name, bytes]);
        }
      }
      await client.query('INSERT INTO pingme_state(id,body) VALUES (1,$1)', [JSON.stringify(db)]);
    });
  }

  async function run(fn) {
    const { rows } = await pool.query(select);
    return context.run({ db: validate(rows[0]?.body) }, fn);
  }

  async function tx(fn, avatar) {
    const local = context.getStore();
    if (!local) throw new Error('Missing request context');
    const { db, result } = await transaction(async (client) => {
      const row = (await client.query(select + ' FOR UPDATE')).rows[0];
      const db = validate(row?.body);
      const result = fn(db);
      if (avatar) {
        await client.query('INSERT INTO pingme_media(name,bytes) VALUES ($1,$2)', [avatar.name, avatar.bytes]);
      }
      const body = JSON.stringify(db);
      await client.query('UPDATE pingme_state SET body=$1 WHERE id=1', [body]);
      await client.query(`INSERT INTO pingme_backups(day,body) VALUES (CURRENT_DATE,$1)
        ON CONFLICT(day) DO UPDATE SET body=EXCLUDED.body`, [body]);
      await client.query('DELETE FROM pingme_backups WHERE day < CURRENT_DATE - 13');
      if (avatar) {
        await client.query(`DELETE FROM pingme_media AS m WHERE NOT EXISTS (
          SELECT 1 FROM pingme_backups b, jsonb_array_elements(b.body->'users') AS u
          WHERE u->>'avatar' = '/media/' || m.name
        )`);
      }
      return { db, result };
    });
    local.db = db;
    return result;
  }

  return {
    init, run, tx,
    read: () => context.getStore().db,
    async getMedia(name) {
      const { rows } = await pool.query('SELECT bytes FROM pingme_media WHERE name=$1', [name]);
      return rows.length ? Buffer.from(rows[0].bytes) : null;
    },
    async check() {
      const { rows } = await pool.query('SELECT 1 FROM pingme_state WHERE id=1');
      return rows.length === 1;
    },
    close: () => pool.end(),
  };
}

module.exports = { createPostgresStore };
