/*
 * SQLite storage, using the SQLite built into Node (node:sqlite).
 * One file, WAL mode, schema upgrades keyed on PRAGMA user_version.
 */
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import * as sqlite from 'node:sqlite'

// The synchronous API is DatabaseSync (Node 22.13+, unflagged)
const Database = sqlite.DatabaseSync

const MIGRATIONS = [
  `
  CREATE TABLE visitors (
    id TEXT PRIMARY KEY,
    first_ts INTEGER NOT NULL,
    last_ts INTEGER NOT NULL,
    first_source TEXT,
    first_campaign TEXT,
    first_path TEXT,
    anon INTEGER NOT NULL DEFAULT 0,
    label TEXT,
    note TEXT
  );

  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    start_ts INTEGER NOT NULL,
    end_ts INTEGER NOT NULL,
    host TEXT,
    entry_path TEXT,
    exit_path TEXT,
    pageviews INTEGER NOT NULL DEFAULT 0,
    active_ms INTEGER NOT NULL DEFAULT 0,
    events INTEGER NOT NULL DEFAULT 0,
    key_events INTEGER NOT NULL DEFAULT 0,
    is_new INTEGER NOT NULL DEFAULT 0,
    referrer TEXT,
    ref_domain TEXT,
    source TEXT,
    medium TEXT,
    campaign TEXT,
    ref_code TEXT,
    utm_term TEXT,
    utm_content TEXT,
    country TEXT,
    country_name TEXT,
    region TEXT,
    city TEXT,
    lat REAL,
    lon REAL,
    asn INTEGER,
    org TEXT,
    ip TEXT,
    ip_ts INTEGER,
    browser TEXT,
    browser_version TEXT,
    os TEXT,
    os_version TEXT,
    device TEXT,
    screen TEXT,
    lang TEXT,
    tz TEXT,
    theme TEXT,
    anon INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX sessions_start ON sessions(start_ts);
  CREATE INDEX sessions_visitor ON sessions(visitor_id, start_ts);

  CREATE TABLE pageviews (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    visitor_id TEXT NOT NULL,
    ts INTEGER NOT NULL,
    end_ts INTEGER NOT NULL,
    seq INTEGER NOT NULL DEFAULT 1,
    path TEXT NOT NULL,
    title TEXT,
    referrer TEXT,
    active_ms INTEGER NOT NULL DEFAULT 0,
    scroll_pct INTEGER NOT NULL DEFAULT 0,
    clicks INTEGER NOT NULL DEFAULT 0,
    vw INTEGER,
    vh INTEGER,
    lcp REAL,
    cls REAL,
    inp REAL,
    fcp REAL,
    ttfb REAL,
    load_ms REAL
  );
  CREATE INDEX pageviews_ts ON pageviews(ts);
  CREATE INDEX pageviews_path ON pageviews(path, ts);
  CREATE INDEX pageviews_session ON pageviews(session_id, seq);

  CREATE TABLE element_views (
    pageview_id TEXT NOT NULL,
    key TEXT NOT NULL,
    ms INTEGER NOT NULL DEFAULT 0,
    first_ms INTEGER,
    PRIMARY KEY (pageview_id, key)
  ) WITHOUT ROWID;
  CREATE INDEX element_views_key ON element_views(key);

  CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    pageview_id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    session_id TEXT NOT NULL,
    visitor_id TEXT NOT NULL,
    ts INTEGER NOT NULL,
    path TEXT,
    name TEXT NOT NULL,
    label TEXT,
    value REAL,
    props TEXT
  );
  CREATE UNIQUE INDEX events_dedupe ON events(pageview_id, seq);
  CREATE INDEX events_ts ON events(ts);
  CREATE INDEX events_name ON events(name, ts);
  CREATE INDEX events_session ON events(session_id, ts);

  CREATE TABLE links (
    code TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT '/',
    note TEXT,
    created_ts INTEGER NOT NULL
  );

  CREATE TABLE admin_sessions (
    id TEXT PRIMARY KEY,
    created_ts INTEGER NOT NULL,
    expires_ts INTEGER NOT NULL
  );

  CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT);
  `,
]

export function openDB(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new Database(file)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA temp_store = MEMORY;
  `)
  const version = db.prepare('PRAGMA user_version').get().user_version
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN')
    try {
      db.exec(MIGRATIONS[v])
      db.exec(`PRAGMA user_version = ${v + 1}`)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  const cache = new Map()
  const stmt = (sql) => {
    let s = cache.get(sql)
    if (!s) {
      s = db.prepare(sql)
      cache.set(sql, s)
    }
    return s
  }

  return {
    raw: db,
    get: (sql, ...args) => stmt(sql).get(...args),
    all: (sql, ...args) => stmt(sql).all(...args),
    run: (sql, ...args) => stmt(sql).run(...args),
    tx(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const out = fn()
        db.exec('COMMIT')
        return out
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
    meta: {
      get: (k) => stmt('SELECT v FROM meta WHERE k = ?').get(k)?.v ?? null,
      set: (k, v) => stmt('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').run(k, String(v)),
    },
    close: () => db.close(),
  }
}
