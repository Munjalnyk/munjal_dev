#!/usr/bin/env node
/*
 * Backs up the analytics database while the server keeps running.
 *
 *   node scripts/backup.mjs
 *
 * VACUUM INTO writes a consistent snapshot, the snapshot is checked, then gzipped to
 * BACKUP_DIR/analytics-YYYYMMDD-HHMMSS.db.gz. Only the newest BACKUP_KEEP backups are kept.
 *   DB_FILE       the database (see .env.example)
 *   BACKUP_DIR    default: a "backups" folder next to the database
 *   BACKUP_KEEP   default: 14
 *
 * To restore one, see docs/deploy-digitalocean.md.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGzip } from 'node:zlib'
import { config } from '../server.mjs'

const dbFile = config.dbFile
const dir = resolve(process.env.BACKUP_DIR ?? join(dirname(dbFile), 'backups'))
const keep = Math.max(1, Math.floor(Number(process.env.BACKUP_KEEP ?? 14)) || 14)
const NAME = /^analytics-\d{8}-\d{6}\.db\.gz$/

if (!existsSync(dbFile)) {
  console.error(`No database at ${dbFile}`)
  process.exit(1)
}
mkdirSync(dir, { recursive: true, mode: 0o750 })
// leftovers from a run that was killed half-way
for (const f of readdirSync(dir)) if (/^\.snapshot-|\.part$/.test(f)) rmSync(join(dir, f), { force: true })

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
const snapshot = join(dir, `.snapshot-${stamp}.db`)
const out = join(dir, `analytics-${stamp}.db.gz`)

try {
  const db = new DatabaseSync(dbFile, { readOnly: true })
  try {
    db.exec('PRAGMA busy_timeout = 15000')
    db.prepare('VACUUM INTO ?').run(snapshot)
  } finally {
    db.close()
  }

  const copy = new DatabaseSync(snapshot, { readOnly: true })
  let counts
  try {
    const check = Object.values(copy.prepare('PRAGMA quick_check').get())[0]
    if (check !== 'ok') throw new Error(`the snapshot failed its check: ${check}`)
    counts = copy.prepare('SELECT (SELECT count(*) FROM pageviews) AS pageviews, (SELECT count(*) FROM visitors) AS visitors').get()
  } finally {
    copy.close()
  }

  await pipeline(createReadStream(snapshot), createGzip({ level: 6 }), createWriteStream(`${out}.part`, { mode: 0o600 }))
  renameSync(`${out}.part`, out)

  const all = readdirSync(dir).filter((f) => NAME.test(f)).sort()
  for (const old of all.slice(0, Math.max(0, all.length - keep))) rmSync(join(dir, old))
  const size = (statSync(out).size / 2 ** 20).toFixed(1)
  console.log(`Backed up to ${out} (${size} MB): ${counts.pageviews} page views, ${counts.visitors} visitors. Keeping the newest ${Math.min(all.length, keep)}.`)
} catch (err) {
  rmSync(`${out}.part`, { force: true })
  console.error(`Backup failed: ${err.message}`)
  process.exitCode = 1
} finally {
  rmSync(snapshot, { force: true })
}
