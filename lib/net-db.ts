import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';

// The hub network database: one SQLite file on this server (AURUM_DATA_DIR/aurum.db), no outside service.
// It holds small JSON documents addressed by path, the same paths lib/net.ts uses:
//   creators/<uid>                 handle, bio, grove and published agents (public)
//   runs/<uid>                     the agents a person ran, one entry per agent per day (public)
//   groves/<uid>                   a Grove its founder started (public)
//   data/users/<uid>/agents/<id>   an agent saved to a person's account (only that person)
// <uid> is the lowercase wallet address that signed in. Anyone reads the public documents; a signed-in
// wallet writes only its own. Every rule is checked here, on the server.

export type Doc = Record<string, unknown>;
export class NetRuleError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const PUBLIC_COLS = new Set(['creators', 'runs', 'groves']);
const PATH_OK = /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/;
const MAX_BYTES = 65536;
const MAX_AGENTS = 100;

export const colOf = (p: string) => p.replace(/\/[^/]+$/, '');
export const idOf = (p: string) => p.slice(p.lastIndexOf('/') + 1);
export const validPath = (p: unknown): p is string =>
  typeof p === 'string' && p.length <= 200 && PATH_OK.test(p) && !p.split('/').some((s) => /^\.+$/.test(s));

type G = { __aurumNetDb?: DatabaseSync; __aurumNetBus?: EventEmitter };
const g = globalThis as G;

/** Changes, for the live stream: { path, data } (data undefined when deleted). */
export const bus: EventEmitter = (g.__aurumNetBus ||= Object.assign(new EventEmitter(), {}).setMaxListeners(0));

export function db(): DatabaseSync {
  if (g.__aurumNetDb) return g.__aurumNetDb;
  const dir = process.env.AURUM_DATA_DIR || path.join(process.cwd(), '.data');
  mkdirSync(dir, { recursive: true });
  const d = new DatabaseSync(path.join(dir, 'aurum.db'));
  d.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS docs (
      path TEXT PRIMARY KEY,
      col TEXT NOT NULL,
      owner TEXT NOT NULL,
      data TEXT NOT NULL CHECK (json_valid(data) AND json_type(data) = 'object' AND length(data) <= ${MAX_BYTES}),
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS docs_col ON docs (col, path);
    CREATE INDEX IF NOT EXISTS docs_owner ON docs (owner);
    CREATE UNIQUE INDEX IF NOT EXISTS docs_handle ON docs (lower(json_extract(data, '$.handle')))
      WHERE col = 'creators' AND coalesce(json_extract(data, '$.handle'), '') <> '';
    CREATE UNIQUE INDEX IF NOT EXISTS docs_grove ON docs (lower(json_extract(data, '$.name')))
      WHERE col = 'groves' AND coalesce(json_extract(data, '$.name'), '') <> '';
  `);
  g.__aurumNetDb = d;
  return d;
}

/** Who may read a collection: the public ones, and a person's own saved agents. */
export function canReadCol(col: string, uid: string | null) {
  return PUBLIC_COLS.has(col) || (!!uid && col === `data/users/${uid}/agents`);
}

/** The paths a signed-in wallet may write: its own, and nothing else. */
export function canWrite(p: string, uid: string | null) {
  if (!uid) return false;
  return p === `creators/${uid}` || p === `runs/${uid}` || p === `groves/${uid}`
    || new RegExp(`^data/users/${uid}/agents/[A-Za-z0-9_-]{1,64}$`).test(p);
}

export function listCol(col: string): Map<string, Doc> {
  const rows = db().prepare('SELECT path, data FROM docs WHERE col = ? ORDER BY path').all(col) as { path: string; data: string }[];
  return new Map(rows.map((r) => [idOf(r.path), JSON.parse(r.data) as Doc]));
}

export function getDoc(p: string): Doc | undefined {
  const r = db().prepare('SELECT data FROM docs WHERE path = ?').get(p) as { data: string } | undefined;
  return r ? (JSON.parse(r.data) as Doc) : undefined;
}

export function setDoc(p: string, data: unknown, uid: string) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new NetRuleError('Could not save: the data is not an object.');
  const text = JSON.stringify(data);
  if (Buffer.byteLength(text) > MAX_BYTES) throw new NetRuleError('That is too long to save.');
  const d = db();
  const col = colOf(p);
  if (p.startsWith('data/users/')) {
    const exists = d.prepare('SELECT 1 FROM docs WHERE path = ?').get(p);
    const n = (d.prepare('SELECT count(*) AS n FROM docs WHERE col = ?').get(col) as { n: number }).n;
    if (!exists && n >= MAX_AGENTS) throw new NetRuleError(`You can save up to ${MAX_AGENTS} agents. Delete one first.`);
  }
  try {
    d.prepare(`INSERT INTO docs (path, col, owner, data, updated_at) VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(path) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
      .run(p, col, uid, text, Date.now());
  } catch (e) {
    const m = String((e as Error).message || '');
    if (/UNIQUE/i.test(m)) throw new NetRuleError(col === 'groves' ? 'A Grove with that name exists. Join it, or pick another name.' : 'That handle is taken. Pick another handle.', 409);
    throw e;
  }
  const value = JSON.parse(text) as Doc;
  bus.emit('change', { path: p, data: value });
  return value;
}

export function deleteDoc(p: string) {
  db().prepare('DELETE FROM docs WHERE path = ?').run(p);
  bus.emit('change', { path: p, data: undefined });
}

// Slows down floods: 60 writes a minute per wallet.
const writes = new Map<string, { n: number; reset: number }>();
export function writeAllowed(uid: string) {
  const now = Date.now(), w = writes.get(uid);
  if (!w || w.reset < now) { writes.set(uid, { n: 1, reset: now + 60_000 }); return true; }
  w.n += 1;
  return w.n <= 60;
}
