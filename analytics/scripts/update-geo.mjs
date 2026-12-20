#!/usr/bin/env node
/*
 * Downloads the latest DB-IP Lite files (IP to city, IP to network), checks them and puts
 * them in place of the old ones. On the droplet, deploy/munjal-geo-update.timer runs this
 * once a month and then reloads the server, which re-opens the files.
 *
 *   node scripts/update-geo.mjs           download a file only if a newer month is out
 *   node scripts/update-geo.mjs --force   download both again
 *
 * Writes to GEO_CITY_FILE and GEO_ASN_FILE (see .env.example). The download is unpacked
 * next to the old file, checked, then renamed over it, so a failed or broken download never
 * replaces a working file.
 *
 * DB-IP Lite is free under CC BY 4.0. The site credits it ("IP geolocation by DB-IP").
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import { MMDB } from '../lib/mmdb.mjs'
import { config } from '../server.mjs'

const BASE = (process.env.GEO_DOWNLOAD_BASE ?? 'https://download.db-ip.com/free').replace(/\/$/, '')
const force = process.argv.includes('--force')
const MB = 2 ** 20

// Well-known public resolvers: any real city or network database places most of them
const SAMPLES = ['8.8.8.8', '1.1.1.1', '9.9.9.9', '208.67.222.222', '2001:4860:4860::8888', '2606:4700:4700::1111']

const KINDS = [
  {
    kind: 'city',
    file: config.cityFile,
    name: (month) => `dbip-city-lite-${month}.mmdb.gz`,
    found: (r) => r?.country?.iso_code ?? r?.country_code,
    minSize: 20 * MB,
  },
  {
    kind: 'asn',
    file: config.asnFile,
    name: (month) => `dbip-asn-lite-${month}.mmdb.gz`,
    found: (r) => r?.autonomous_system_number,
    minSize: 1 * MB,
  },
]

/** This month and last month as YYYY-MM (UTC): early in a month the new files may not be out yet. */
function months(now = new Date()) {
  const at = (offset) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)).toISOString().slice(0, 7)
  return [at(0), at(-1)]
}

/** A small file next to each database remembers which month's release it is. */
const releaseFile = (file) => `${file}.release`
function installedRelease(file) {
  try {
    return existsSync(file) ? readFileSync(releaseFile(file), 'utf8').trim() : null
  } catch {
    return null
  }
}

function limit(max, what) {
  let seen = 0
  return new Transform({
    transform(chunk, _enc, done) {
      seen += chunk.length
      if (seen > max) return done(new Error(`${what} is larger than ${Math.round(max / MB)} MB, stopping`))
      done(null, chunk)
    },
  })
}

/** Downloads and unpacks url to tmp. Returns false if the file isn't published (404). */
async function download(url, tmp) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15 * 60000) })
  if (res.status === 404) {
    await res.body?.cancel()
    return false
  }
  if (!res.ok || !res.body) throw new Error(`${url}: HTTP ${res.status}`)
  await pipeline(Readable.fromWeb(res.body), limit(500 * MB, 'the download'), createGunzip(), limit(1500 * MB, 'the unpacked file'), createWriteStream(tmp, { mode: 0o640 }))
  return true
}

function check(tmp, { kind, found, minSize }) {
  const size = statSync(tmp).size
  if (size < minSize) throw new Error(`${kind}: the new file is only ${(size / MB).toFixed(1)} MB`)
  const db = new MMDB(tmp) // throws if it isn't a MaxMind DB file
  try {
    const hits = SAMPLES.filter((ip) => found(db.get(ip))).length
    if (hits < SAMPLES.length - 2) throw new Error(`${kind}: only ${hits} of ${SAMPLES.length} test addresses were found in the new file`)
    return { type: db.meta.database_type, built: new Date(db.meta.build_epoch * 1000).toISOString().slice(0, 10), size }
  } finally {
    db.close()
  }
}

async function update(spec) {
  const { kind, file } = spec
  const have = installedRelease(file)
  mkdirSync(dirname(file), { recursive: true })
  for (const month of months()) {
    if (have === month && !force) return `${kind}: up to date (${month})`
    const url = `${BASE}/${spec.name(month)}`
    const tmp = `${file}.download`
    rmSync(tmp, { force: true })
    try {
      if (!(await download(url, tmp))) continue // not published yet: try last month
      const info = check(tmp, spec)
      renameSync(tmp, file)
      writeFileSync(releaseFile(file), `${month}\n`)
      return `${kind}: installed ${month} (${info.type}, built ${info.built}, ${(info.size / MB).toFixed(0)} MB)`
    } finally {
      rmSync(tmp, { force: true })
    }
  }
  throw new Error(`${kind}: no file found for ${months().join(' or ')} at ${BASE}`)
}

let failed = false
for (const spec of KINDS) {
  try {
    console.log(await update(spec))
  } catch (err) {
    failed = true
    const cause = err.cause ? ` (${err.cause.code ?? err.cause.message})` : ''
    console.error(`${spec.kind}: update failed: ${err.message}${cause}`)
  }
}
process.exit(failed ? 1 : 0)
