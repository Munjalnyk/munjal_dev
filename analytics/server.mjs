#!/usr/bin/env node
/*
 * munjal.dev analytics: a small first-party analytics server.
 *
 *   POST /api/e            beacons from the site's tracker
 *   GET  /admin            the dashboard (password protected)
 *   /api/admin/*           dashboard data
 *   GET  /api/health       liveness check
 *
 * No third-party services: data stays in one SQLite file on this machine,
 * IP locations come from local DB-IP Lite files. Configure with env vars
 * (see analytics/.env.example).
 */
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { limiter, newToken, parseCookies, tokenId, verifyPassword } from './lib/auth.mjs'
import { openDB } from './lib/db.mjs'
import { createGeo } from './lib/geo.mjs'
import { createIngest } from './lib/ingest.mjs'
import { createQueries } from './lib/queries.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const VERSION = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')).version

const list = (v, d) => (v ?? d).split(',').map((s) => s.trim()).filter(Boolean)
const env = process.env
export const config = {
  port: Number(env.PORT ?? 8787),
  host: env.HOST ?? '127.0.0.1',
  dbFile: resolve(env.DB_FILE ?? join(here, 'data', 'analytics.db')),
  cityFile: resolve(env.GEO_CITY_FILE ?? join(here, 'data', 'geo', 'dbip-city-lite.mmdb')),
  asnFile: resolve(env.GEO_ASN_FILE ?? join(here, 'data', 'geo', 'dbip-asn-lite.mmdb')),
  passwordHash: env.ADMIN_PASSWORD_HASH ?? '',
  siteHosts: list(env.SITE_HOSTS, 'munjal.dev,www.munjal.dev,test.munjal.dev,localhost,127.0.0.1'),
  allowedOrigins: list(env.ALLOWED_ORIGINS, 'https://munjal.dev,https://www.munjal.dev,https://test.munjal.dev'),
  publicUrl: (env.PUBLIC_SITE_URL ?? 'https://munjal.dev').replace(/\/$/, ''),
  ipMode: ['full', 'truncated', 'none'].includes(env.IP_MODE) ? env.IP_MODE : 'truncated',
  ipRetentionDays: Number(env.IP_RETENTION_DAYS ?? 30),
  dataRetentionDays: Number(env.DATA_RETENTION_DAYS ?? 730),
  tz: env.DASHBOARD_TZ ?? 'Australia/Sydney',
  trustProxy: env.TRUST_PROXY !== '0',
  clientIpHeader: (env.CLIENT_IP_HEADER ?? '').toLowerCase(),
  cookieSecure: env.COOKIE_SECURE !== '0',
  sessionDays: Number(env.ADMIN_SESSION_DAYS ?? 30),
}

const log = (...a) => console.log(new Date().toISOString(), ...a)

export function createApp(cfg = config) {
  const db = openDB(cfg.dbFile)
  const geo = createGeo({ cityFile: cfg.cityFile, asnFile: cfg.asnFile, log })
  const ingest = createIngest({ db, geo, ipMode: cfg.ipMode, siteHosts: cfg.siteHosts, log })
  const q = createQueries({ db, tz: cfg.tz })
  const beaconLimit = limiter({ limit: 240, windowMs: 60000 })
  const loginLimit = limiter({ limit: 10, windowMs: 15 * 60000 })
  const adminDir = join(here, 'admin')

  const COOKIE = 'mn_admin'

  function clientIP(req) {
    const remote = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '')
    const loopback = remote === '127.0.0.1' || remote === '::1'
    if (!cfg.trustProxy || !loopback) return remote || null
    if (cfg.clientIpHeader && req.headers[cfg.clientIpHeader]) return String(req.headers[cfg.clientIpHeader]).trim()
    const xff = req.headers['x-forwarded-for']
    if (xff) {
      // the right-most entry was added by our own proxy (Caddy), so it can't be forged
      const hops = String(xff).split(',').map((s) => s.trim()).filter(Boolean)
      return (hops[hops.length - 1] ?? remote).replace(/^::ffff:/, '')
    }
    return remote || null
  }

  const send = (res, status, body, headers = {}) => {
    const isJson = body !== null && typeof body === 'object' && !Buffer.isBuffer(body)
    const data = isJson ? JSON.stringify(body) : body ?? ''
    res.writeHead(status, {
      'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    })
    res.end(data)
  }

  // An oversized body is read to the end and dropped, so the client still gets a clean 413
  // (only a body many times over the limit gets its connection cut)
  function readBody(req, max) {
    return new Promise((ok, fail) => {
      let size = 0
      let over = false
      const chunks = []
      req.on('data', (c) => {
        size += c.length
        if (size > max * 32) return req.destroy()
        if (over) return
        if (size > max) {
          over = true
          chunks.length = 0
        } else chunks.push(c)
      })
      req.on('end', () => (over ? fail(Object.assign(new Error('too large'), { status: 413 })) : ok(Buffer.concat(chunks).toString('utf8'))))
      req.on('error', fail)
    })
  }

  function authed(req) {
    const token = parseCookies(req.headers.cookie)[COOKIE]
    if (!token) return false
    const row = db.get('SELECT expires_ts FROM admin_sessions WHERE id = ?', tokenId(token))
    return Boolean(row && row.expires_ts > Date.now())
  }

  // Changes must come from the dashboard page itself (with SameSite=Strict cookies this blocks CSRF twice over)
  function sameOrigin(req) {
    const site = req.headers['sec-fetch-site']
    if (site && site !== 'same-origin') return false
    const origin = req.headers.origin
    if (!origin) return Boolean(site)
    try {
      const host = req.headers['x-forwarded-host'] ?? req.headers.host
      return new URL(origin).host === host
    } catch {
      return false
    }
  }

  const cookie = (value, maxAge) =>
    `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${cfg.cookieSecure ? '; Secure' : ''}`

  const ADMIN_HEADERS = {
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
  }

  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
  }

  function serveStatic(req, res, rel) {
    const file = normalize(join(adminDir, rel))
    if (!file.startsWith(adminDir)) return send(res, 404, 'Not found')
    let st
    try {
      st = statSync(file)
      if (!st.isFile()) throw new Error('not a file')
    } catch {
      return send(res, 404, 'Not found', ADMIN_HEADERS)
    }
    const etag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, ...ADMIN_HEADERS })
      return res.end()
    }
    res.writeHead(200, {
      'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      ...ADMIN_HEADERS,
    })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file).pipe(res)
  }

  // dates in the dashboard's time zone, in a form spreadsheets read as a date
  const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: cfg.tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const localTime = new Intl.DateTimeFormat('en-CA', { timeZone: cfg.tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const stamp = (ts) => `${localDate.format(ts)} ${localTime.format(ts)}`

  function csv(rows) {
    if (!rows.length) return ''
    const cols = Object.keys(rows[0])
    const isTime = (c) => c === 'ts' || c.endsWith('_ts')
    const cell = (v, c) => {
      if (v === null || v === undefined) return ''
      const s = isTime(c) && Number.isFinite(v) ? stamp(v) : String(v)
      // keep spreadsheet apps from running formulas that arrive in visitor data
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
      return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
    }
    return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c], c)).join(','))].join('\n')
  }

  const slug = (s) =>
    String(s)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)

  async function handleAdminApi(req, res, url) {
    const route = url.pathname.slice('/api/admin/'.length)
    const params = Object.fromEntries(url.searchParams)

    if (route === 'login' && req.method === 'POST') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'Bad origin' })
      const ip = clientIP(req) ?? 'unknown'
      if (!loginLimit.take(ip)) return send(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' })
      if (!cfg.passwordHash) return send(res, 503, { error: 'No admin password is set on the server (ADMIN_PASSWORD_HASH).' })
      let body = {}
      try {
        body = JSON.parse(await readBody(req, 4096))
      } catch {
        return send(res, 400, { error: 'Bad request' })
      }
      if (!verifyPassword(body.password ?? '', cfg.passwordHash)) return send(res, 401, { error: 'Wrong password' })
      loginLimit.reset(ip)
      const token = newToken()
      const maxAge = cfg.sessionDays * 86400
      db.run('INSERT INTO admin_sessions (id, created_ts, expires_ts) VALUES (?, ?, ?)', tokenId(token), Date.now(), Date.now() + maxAge * 1000)
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(token, maxAge) })
    }

    if (route === 'logout' && req.method === 'POST') {
      const token = parseCookies(req.headers.cookie)[COOKIE]
      if (token) db.run('DELETE FROM admin_sessions WHERE id = ?', tokenId(token))
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) })
    }

    if (!authed(req)) return send(res, 401, { error: 'Not logged in' })
    if (req.method !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'Bad origin' })

    const readJson = async () => {
      try {
        return JSON.parse(await readBody(req, 8192))
      } catch {
        return null
      }
    }

    switch (`${req.method} ${route}`) {
      case 'GET me':
        return send(res, 200, {
          ok: true,
          tz: cfg.tz,
          site: cfg.publicUrl,
          ipMode: cfg.ipMode,
          ipRetentionDays: cfg.ipRetentionDays,
          dataRetentionDays: cfg.dataRetentionDays,
          geo: geo.available,
          geoMeta: geo.meta,
          hosts: q.hosts(),
          version: VERSION,
        })
      case 'GET overview':
        return send(res, 200, q.overview(params))
      case 'GET live':
        return send(res, 200, q.live())
      case 'GET pages':
        return send(res, 200, q.pages(params))
      case 'GET page':
        return send(res, 200, q.page(params))
      case 'GET elements':
        return send(res, 200, q.elements(params))
      case 'GET sources':
        return send(res, 200, q.sources(params))
      case 'GET audience':
        return send(res, 200, q.audience(params))
      case 'GET tech':
        return send(res, 200, q.tech(params))
      case 'GET events':
        return send(res, 200, q.events(params))
      case 'GET vitals':
        return send(res, 200, q.vitals(params))
      case 'GET sessions':
        return send(res, 200, q.sessions(params))
      case 'GET session': {
        const s = q.session(params.id ?? '')
        return s ? send(res, 200, s) : send(res, 404, { error: 'No such session' })
      }
      case 'GET visitors':
        return send(res, 200, q.visitors(params))
      case 'GET visitor': {
        const v = q.visitor(params.id ?? '')
        return v ? send(res, 200, v) : send(res, 404, { error: 'No such visitor' })
      }
      case 'POST visitor': {
        const b = await readJson()
        if (!b?.id) return send(res, 400, { error: 'Missing id' })
        db.run('UPDATE visitors SET label = ?, note = ? WHERE id = ?', String(b.label ?? '').slice(0, 80) || null, String(b.note ?? '').slice(0, 1000) || null, String(b.id))
        return send(res, 200, { ok: true })
      }
      case 'DELETE visitor': {
        const id = params.id ?? ''
        db.tx(() => {
          db.run('DELETE FROM element_views WHERE pageview_id IN (SELECT id FROM pageviews WHERE visitor_id = ?)', id)
          db.run('DELETE FROM events WHERE visitor_id = ?', id)
          db.run('DELETE FROM pageviews WHERE visitor_id = ?', id)
          db.run('DELETE FROM sessions WHERE visitor_id = ?', id)
          db.run('DELETE FROM visitors WHERE id = ?', id)
        })
        return send(res, 200, { ok: true })
      }
      case 'GET links':
        return send(res, 200, { site: cfg.publicUrl, links: q.links() })
      case 'POST links': {
        const b = await readJson()
        const label = String(b?.label ?? '').trim().slice(0, 80)
        if (!label) return send(res, 400, { error: 'Give the link a name' })
        let code = slug(b.code || label)
        if (!code) code = newToken().slice(0, 8).toLowerCase()
        if (db.get('SELECT 1 FROM links WHERE code = ?', code)) code = `${code}-${newToken().slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`
        let target = String(b.target ?? '/').trim() || '/'
        if (!target.startsWith('/')) target = '/' + target
        db.run('INSERT INTO links (code, label, target, note, created_ts) VALUES (?, ?, ?, ?, ?)', code, label, target.slice(0, 200), String(b.note ?? '').slice(0, 300) || null, Date.now())
        return send(res, 200, { ok: true, code })
      }
      case 'DELETE links':
        db.run('DELETE FROM links WHERE code = ?', params.code ?? '')
        return send(res, 200, { ok: true })
      case 'GET export': {
        const type = ['sessions', 'events', 'elements', 'pageviews'].includes(params.type) ? params.type : 'pageviews'
        const r = q.range(params)
        const name = `munjal-analytics-${type}-${localDate.format(r.from)}-to-${localDate.format(r.to - 1)}.csv`
        return send(res, 200, csv(q.exportRows(type, params)), {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${name}"`,
        })
      }
      default:
        return send(res, 404, { error: 'Unknown endpoint' })
    }
  }

  async function handle(req, res) {
    const url = new URL(req.url ?? '/', 'http://local')
    const path = url.pathname

    if (path === '/api/e') {
      if (req.method === 'OPTIONS') return send(res, 204, '')
      if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })
      const origin = req.headers.origin
      if (origin && !cfg.allowedOrigins.includes(origin) && !cfg.siteHosts.includes(safeHost(origin))) return send(res, 403, { error: 'Origin not allowed' })
      const ip = clientIP(req)
      if (!beaconLimit.take(ip ?? 'unknown')) return send(res, 429, { error: 'Slow down' })
      let body
      try {
        body = JSON.parse(await readBody(req, 32 * 1024))
      } catch (err) {
        return send(res, err.status ?? 400, { error: 'Bad payload' })
      }
      try {
        ingest.handle(body, { ip, ua: String(req.headers['user-agent'] ?? '') })
      } catch (err) {
        log('ingest error:', err.message)
        return send(res, 500, { error: 'Could not store' })
      }
      return send(res, 200, { ok: true })
    }

    if (path === '/api/health') return send(res, 200, { ok: true, version: VERSION, geo: geo.available })

    if (path.startsWith('/api/admin/')) return handleAdminApi(req, res, url)

    if (path === '/admin' || path === '/admin/') return serveStatic(req, res, 'index.html')
    if (path.startsWith('/admin/')) return serveStatic(req, res, path.slice('/admin/'.length))

    return send(res, 404, 'Not found')
  }

  const safeHost = (origin) => {
    try {
      return new URL(origin).hostname
    } catch {
      return ''
    }
  }

  const server = createServer((req, res) => {
    handle(req, res).catch((err) => {
      log('request error:', err.message)
      if (!res.headersSent) send(res, err.status ?? 500, { error: err.status === 413 ? 'Too large' : 'Server error' })
      else res.end()
    })
  })

  const maintain = () => {
    try {
      ingest.maintain({ ipRetentionDays: cfg.ipRetentionDays, dataRetentionDays: cfg.dataRetentionDays })
    } catch (err) {
      log('maintenance error:', err.message)
    }
  }

  return { server, db, geo, ingest, queries: q, maintain }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const app = createApp()
  app.server.listen(config.port, config.host, () => {
    log(`analytics ${VERSION} listening on http://${config.host}:${config.port}`)
    log(`database ${config.dbFile}; IP mode ${config.ipMode}; geo city=${app.geo.available.city} asn=${app.geo.available.asn}`)
    if (!config.passwordHash) log('ADMIN_PASSWORD_HASH is not set: the dashboard login is disabled')
  })
  app.maintain()
  const timer = setInterval(app.maintain, 6 * 3600000)
  timer.unref()
  process.on('SIGHUP', () => {
    app.geo.reload()
    log('reloaded geo databases', JSON.stringify(app.geo.available))
  })
  const stop = () => {
    app.server.close(() => {
      app.db.close()
      process.exit(0)
    })
    setTimeout(() => process.exit(0), 3000).unref()
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}
