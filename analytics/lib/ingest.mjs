/*
 * Turns tracker beacons into rows. Every write is idempotent: page views
 * are keyed by the id the browser made, engagement numbers only ever grow,
 * and events are de-duplicated by (page view, sequence number), so a
 * beacon that arrives twice changes nothing.
 */
import { createHash, randomBytes } from 'node:crypto'
import { isBot, parseUA } from './ua.mjs'

const ID = /^[A-Za-z0-9_-]{8,64}$/
const KEY_EVENTS = new Set(['download', 'outbound', 'email_click', 'phone_click', 'contact_compose', 'copy_email', 'vcard_download'])
const CAMPAIGN_KEYS = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
const MAX_EVENTS = 60
const MAX_ELEMENTS = 80

// Order matters: specific hosts before the general ones (gemini.google.com before google.*)
const SOURCES = [
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, 'ChatGPT', 'ai'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity', 'ai'],
  [/(^|\.)claude\.ai$/, 'Claude', 'ai'],
  [/^gemini\.google\.com$/, 'Gemini', 'ai'],
  [/(^|\.)copilot\.microsoft\.com$/, 'Copilot', 'ai'],
  [/^mail\.google\.com$/, 'Gmail', 'email'],
  [/(^|\.)outlook\.(live|office|office365)\.com$|^outlook\.com$/, 'Outlook', 'email'],
  [/^mail\.yahoo\.com$/, 'Yahoo Mail', 'email'],
  [/(^|\.)google\.[a-z.]+$/, 'Google', 'search'],
  [/(^|\.)bing\.com$/, 'Bing', 'search'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo', 'search'],
  [/(^|\.)yahoo\.com$/, 'Yahoo', 'search'],
  [/(^|\.)ecosia\.org$/, 'Ecosia', 'search'],
  [/(^|\.)search\.brave\.com$/, 'Brave Search', 'search'],
  [/(^|\.)baidu\.com$/, 'Baidu', 'search'],
  [/(^|\.)yandex\.[a-z]+$/, 'Yandex', 'search'],
  [/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin\.android$/, 'LinkedIn', 'social'],
  [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, 'X', 'social'],
  [/(^|\.)facebook\.com$|^fb\.me$|^com\.facebook\.katana$/, 'Facebook', 'social'],
  [/(^|\.)instagram\.com$/, 'Instagram', 'social'],
  [/(^|\.)reddit\.com$/, 'Reddit', 'social'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'YouTube', 'social'],
  [/^news\.ycombinator\.com$/, 'Hacker News', 'social'],
  [/(^|\.)github\.com$/, 'GitHub', 'referral'],
  [/(^|\.)seek\.com\.au$|(^|\.)seek\.co\.nz$/, 'SEEK', 'jobs'],
  [/(^|\.)indeed\.[a-z.]+$/, 'Indeed', 'jobs'],
  [/(^|\.)glassdoor\.[a-z.]+$/, 'Glassdoor', 'jobs'],
  [/(^|\.)myworkdayjobs\.com$|(^|\.)workday\.com$/, 'Workday', 'jobs'],
  [/(^|\.)greenhouse\.io$/, 'Greenhouse', 'jobs'],
  [/(^|\.)lever\.co$/, 'Lever', 'jobs'],
  [/(^|\.)smartrecruiters\.com$/, 'SmartRecruiters', 'jobs'],
]

const str = (v, max = 200) => {
  if (v === undefined || v === null) return null
  const s = String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim()
  return s ? s.slice(0, max) : null
}
const num = (v, min, max) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null
}
const int = (v, min, max) => {
  const n = num(v, min, max)
  return n === null ? null : Math.round(n)
}

/** One name per page: no query or hash, no .html, no trailing slash (/projects/x.html = /projects/x/ = /projects/x) */
function cleanPath(p) {
  const s = str(p, 300)
  if (!s || !s.startsWith('/') || s.startsWith('//')) return null
  let path = s.split('#')[0].split('?')[0]
  path = path.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '')
  if (path.length > 1) path = path.replace(/\/+$/, '')
  return path || '/'
}

const cleanHost = (h) => {
  const s = str(h, 100)?.toLowerCase()
  return s && /^[a-z0-9.-]+$/.test(s) ? s : null
}

export function truncateIP(ip) {
  if (!ip) return null
  if (ip.includes('.') && !ip.includes(':')) return ip.split('.').slice(0, 3).join('.') + '.0'
  const groups = ip.split('::')[0].split(':').slice(0, 3)
  return groups.join(':') + '::'
}

export function classifyReferrer(referrer, siteHosts) {
  if (!referrer) return null
  let host
  try {
    const u = new URL(referrer)
    host = u.protocol === 'android-app:' ? u.hostname || u.pathname.replace(/^\/\//, '').split('/')[0] : u.hostname
  } catch {
    return null
  }
  host = String(host).toLowerCase().replace(/^www\./, '')
  if (!host || siteHosts.has(host)) return null
  for (const [re, name, medium] of SOURCES) if (re.test(host)) return { domain: host, source: name, medium }
  return { domain: host, source: host, medium: 'referral' }
}

export function createIngest({ db, geo, ipMode = 'truncated', siteHosts = [], log = () => {} }) {
  const hosts = new Set(siteHosts.map((h) => h.toLowerCase().replace(/^www\./, '')))
  let salt = { day: '', value: '' }

  // Anonymous visitors get an id that only lasts a day (Plausible-style): hash of a daily salt, IP and browser
  function dailySalt(now) {
    const day = new Date(now).toISOString().slice(0, 10)
    if (salt.day !== day) {
      let value = db.meta.get(`salt:${day}`)
      if (!value) {
        value = randomBytes(16).toString('hex')
        db.meta.set(`salt:${day}`, value)
        db.run("DELETE FROM meta WHERE k LIKE 'salt:%' AND k <> ?", `salt:${day}`)
      }
      salt = { day, value }
    }
    return salt.value
  }

  function attribution(pv) {
    const q = {}
    for (const k of CAMPAIGN_KEYS) {
      const v = str(pv.q?.[k], 120)
      if (v) q[k] = v
    }
    const ref = classifyReferrer(str(pv.ref, 500), hosts)
    const out = {
      referrer: ref ? str(pv.ref, 500) : null,
      ref_domain: ref?.domain ?? null,
      source: ref?.source ?? 'Direct',
      medium: ref?.medium ?? 'direct',
      campaign: null,
      ref_code: null,
      utm_term: q.utm_term ?? null,
      utm_content: q.utm_content ?? null,
    }
    if (q.ref) {
      const code = q.ref.toLowerCase()
      const link = db.get('SELECT label FROM links WHERE code = ?', code)
      out.ref_code = code
      out.source = link?.label ?? q.ref
      out.medium = link ? 'tracked link' : 'ref'
    }
    if (q.utm_source) {
      out.source = q.utm_source
      out.medium = q.utm_medium ?? 'utm'
    }
    if (q.utm_campaign) out.campaign = q.utm_campaign
    return out
  }

  /**
   * @param {object} body parsed JSON from the tracker
   * @param {{ip: string|null, ua: string, now?: number}} ctx
   * @returns {{stored: boolean, reason?: string}}
   */
  function handle(body, ctx) {
    const now = ctx.now ?? Date.now()
    if (!body || typeof body !== 'object' || body.v !== 1) return { stored: false, reason: 'bad payload' }
    if (isBot(ctx.ua)) return { stored: false, reason: 'bot' }

    const sid = ID.test(body.sid ?? '') ? body.sid : null
    if (!sid) return { stored: false, reason: 'bad session id' }
    const anon = !(typeof body.vid === 'string' && ID.test(body.vid))
    const visitorId = anon
      ? 'anon-' + createHash('sha256').update(`${dailySalt(now)}|${ctx.ip ?? ''}|${ctx.ua}`).digest('base64url').slice(0, 22)
      : body.vid

    // browser clocks drift: shift client times onto the server clock
    const skew = Number.isFinite(body.now) ? now - body.now : 0
    const at = (clientTs) => {
      const t = Number.isFinite(clientTs) ? clientTs + skew : now
      return Math.min(now, Math.max(now - 86400000, Math.round(t)))
    }

    return db.tx(() => {
      if (body.pv && typeof body.pv === 'object') pageview(body.pv, { sid, visitorId, anon, ctx, now, at })
      if (body.eng && typeof body.eng === 'object') engagement(body.eng, { sid, now })
      if (Array.isArray(body.ev)) events(body.ev.slice(0, MAX_EVENTS), { sid, visitorId, at })
      return { stored: true }
    })
  }

  function pageview(pv, { sid, visitorId, anon, ctx, now, at }) {
    const pid = ID.test(pv.pid ?? '') ? pv.pid : null
    const path = cleanPath(pv.path)
    if (!pid || !path) return
    if (db.get('SELECT 1 FROM pageviews WHERE id = ?', pid)) return
    const ts = at(pv.t0)

    let session = db.get('SELECT id, pageviews FROM sessions WHERE id = ?', sid)
    if (!session) {
      const a = attribution(pv)
      let isNew = 0
      if (!db.get('SELECT 1 FROM visitors WHERE id = ?', visitorId)) {
        isNew = 1
        db.run(
          'INSERT INTO visitors (id, first_ts, last_ts, first_source, first_campaign, first_path, anon) VALUES (?, ?, ?, ?, ?, ?, ?)',
          visitorId, ts, ts, a.source, a.campaign ?? a.ref_code, path, anon ? 1 : 0,
        )
      }
      const g = geo?.lookup(ctx.ip) ?? {}
      const hints = pv.hints && typeof pv.hints === 'object' ? pv.hints : {}
      const ua = parseUA(ctx.ua, { brands: hints.brands, mobile: hints.mobile, platform: hints.platform, touch: num(pv.touch, 0, 20) ?? 0 })
      const sw = int(pv.sw, 0, 20000)
      const sh = int(pv.sh, 0, 20000)
      const ip = anon || ipMode === 'none' ? null : ipMode === 'full' ? ctx.ip : truncateIP(ctx.ip)
      db.run(
        `INSERT INTO sessions (id, visitor_id, start_ts, end_ts, host, entry_path, exit_path, is_new,
           referrer, ref_domain, source, medium, campaign, ref_code, utm_term, utm_content,
           country, country_name, region, city, lat, lon, asn, org, ip, ip_ts,
           browser, browser_version, os, os_version, device, screen, lang, tz, theme, anon)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        sid, visitorId, ts, ts, cleanHost(pv.host), path, path, isNew,
        a.referrer, a.ref_domain, a.source, a.medium, a.campaign, a.ref_code, a.utm_term, a.utm_content,
        g.country ?? null, g.countryName ?? null, g.region ?? null, g.city ?? null, g.lat ?? null, g.lon ?? null, g.asn ?? null, g.org ?? null,
        ip, ip ? now : null,
        ua.browser, ua.browserVersion, ua.os, ua.osVersion, ua.device,
        sw && sh ? `${sw}x${sh}` : null, str(pv.lang, 35), str(pv.tz, 64) ?? g.tz ?? null, str(pv.theme, 10), anon ? 1 : 0,
      )
      session = { id: sid, pageviews: 0 }
    }

    const vitals = pv.nav && typeof pv.nav === 'object' ? pv.nav : {}
    db.run(
      `INSERT INTO pageviews (id, session_id, visitor_id, ts, end_ts, seq, path, title, referrer, vw, vh, ttfb, load_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      pid, sid, visitorId, ts, ts, session.pageviews + 1, path, str(pv.title, 200), str(pv.ref, 500),
      int(pv.vw, 0, 20000), int(pv.vh, 0, 20000), num(vitals.ttfb, 0, 120000), num(vitals.load, 0, 300000),
    )
    db.run(
      // the newest page view has the highest seq, so it is the exit page until another arrives
      'UPDATE sessions SET pageviews = pageviews + 1, end_ts = MAX(end_ts, ?), exit_path = ? WHERE id = ?',
      ts, path, sid,
    )
    db.run('UPDATE visitors SET last_ts = MAX(last_ts, ?) WHERE id = ?', ts, visitorId)
  }

  function engagement(eng, { sid, now }) {
    const pid = ID.test(eng.pid ?? '') ? eng.pid : null
    if (!pid) return
    const row = db.get('SELECT session_id FROM pageviews WHERE id = ?', pid)
    if (!row || row.session_id !== sid) return
    const v = eng.vitals && typeof eng.vitals === 'object' ? eng.vitals : {}
    db.run(
      `UPDATE pageviews SET
         active_ms = MAX(active_ms, ?), scroll_pct = MAX(scroll_pct, ?), clicks = MAX(clicks, ?), end_ts = MAX(end_ts, ?),
         lcp = COALESCE(?, lcp), cls = COALESCE(?, cls), inp = COALESCE(?, inp), fcp = COALESCE(?, fcp), ttfb = COALESCE(?, ttfb)
       WHERE id = ?`,
      int(eng.active, 0, 86400000) ?? 0, int(eng.scroll, 0, 100) ?? 0, int(eng.clicks, 0, 100000) ?? 0, now,
      num(v.lcp, 0, 120000), num(v.cls, 0, 100), num(v.inp, 0, 120000), num(v.fcp, 0, 120000), num(v.ttfb, 0, 120000),
      pid,
    )
    if (eng.el && typeof eng.el === 'object') {
      const first = eng.first && typeof eng.first === 'object' ? eng.first : {}
      for (const [k, ms] of Object.entries(eng.el).slice(0, MAX_ELEMENTS)) {
        const key = str(k, 80)
        const t = int(ms, 0, 86400000)
        if (!key || t === null) continue
        db.run(
          `INSERT INTO element_views (pageview_id, key, ms, first_ms) VALUES (?, ?, ?, ?)
           ON CONFLICT(pageview_id, key) DO UPDATE SET ms = MAX(ms, excluded.ms), first_ms = MIN(COALESCE(first_ms, excluded.first_ms), COALESCE(excluded.first_ms, first_ms))`,
          pid, key, t, int(first[k], 0, 86400000),
        )
      }
    }
    db.run(
      `UPDATE sessions SET active_ms = (SELECT COALESCE(SUM(active_ms), 0) FROM pageviews WHERE session_id = ?), end_ts = MAX(end_ts, ?) WHERE id = ?`,
      sid, now, sid,
    )
  }

  function events(list, { sid, visitorId, at }) {
    let added = 0
    let keys = 0
    let last = 0
    for (const e of list) {
      if (!e || typeof e !== 'object') continue
      const pid = ID.test(e.pid ?? '') ? e.pid : null
      const name = str(e.n, 40)
      const seq = int(e.i, 0, 1e9)
      if (!pid || !name || seq === null || !/^[a-z0-9_:-]+$/i.test(name)) continue
      const pv = db.get('SELECT session_id, path FROM pageviews WHERE id = ?', pid)
      if (!pv || pv.session_id !== sid) continue
      let props = null
      if (e.p && typeof e.p === 'object') {
        const json = JSON.stringify(e.p)
        if (json.length <= 1000) props = json
      }
      const ts = at(e.at)
      const r = db.run(
        'INSERT OR IGNORE INTO events (pageview_id, seq, session_id, visitor_id, ts, path, name, label, value, props) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        pid, seq, sid, visitorId, ts, pv.path, name, str(e.l, 300), num(e.v, -1e12, 1e12), props,
      )
      if (r.changes) {
        added += 1
        if (KEY_EVENTS.has(name)) keys += 1
        last = Math.max(last, ts)
      }
    }
    if (added) {
      db.run('UPDATE sessions SET events = events + ?, key_events = key_events + ?, end_ts = MAX(end_ts, ?) WHERE id = ?', added, keys, last, sid)
      db.run('UPDATE visitors SET last_ts = MAX(last_ts, ?) WHERE id = ?', last, visitorId)
    }
  }

  /** Daily upkeep: forget stored IPs after the retention window, drop old raw data if configured. */
  function maintain({ ipRetentionDays = 30, dataRetentionDays = 0 } = {}, now = Date.now()) {
    const ipCut = now - ipRetentionDays * 86400000
    const cleared = db.run('UPDATE sessions SET ip = NULL, ip_ts = NULL WHERE ip IS NOT NULL AND ip_ts < ?', ipCut).changes
    let removed = 0
    if (dataRetentionDays > 0) {
      const cut = now - dataRetentionDays * 86400000
      db.tx(() => {
        db.run('DELETE FROM element_views WHERE pageview_id IN (SELECT id FROM pageviews WHERE ts < ?)', cut)
        db.run('DELETE FROM events WHERE ts < ?', cut)
        db.run('DELETE FROM pageviews WHERE ts < ?', cut)
        removed = db.run('DELETE FROM sessions WHERE end_ts < ?', cut).changes
        db.run('DELETE FROM visitors WHERE last_ts < ? AND id NOT IN (SELECT DISTINCT visitor_id FROM sessions)', cut)
      })
    }
    db.run('DELETE FROM admin_sessions WHERE expires_ts < ?', now)
    if (cleared || removed) log(`maintenance: cleared ${cleared} stored IPs, removed ${removed} old sessions`)
  }

  return { handle, maintain }
}
