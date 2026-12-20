/*
 * Read side for the dashboard. Ranges are worked out in the owner's time
 * zone (default Australia/Sydney), so "today" and daily buckets follow
 * local midnight, including daylight-saving days.
 */

const DAY = 86400000
const ENGAGED_MS = 10000
const KEY_EVENTS = "'download','outbound','email_click','phone_click','contact_compose','copy_email','vcard_download'"

/* ── time zone helpers ─────────────────────────────────────── */

const dtfCache = new Map()
function parts(ts, tz) {
  let dtf = dtfCache.get(tz)
  if (!dtf) {
    dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    })
    dtfCache.set(tz, dtf)
  }
  const o = {}
  for (const p of dtf.formatToParts(new Date(ts))) o[p.type] = p.value
  return o
}

export function tzOffset(ts, tz) {
  const p = parts(ts, tz)
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return asUTC - Math.floor(ts / 1000) * 1000
}

/** UTC instant of local midnight for the local date containing ts. */
export function startOfDay(ts, tz) {
  const off = tzOffset(ts, tz)
  const localMidnight = Math.floor((ts + off) / DAY) * DAY
  let utc = localMidnight - off
  const off2 = tzOffset(utc, tz)
  if (off2 !== off) utc = localMidnight - off2
  return utc
}

/** UTC instant of local midnight for a YYYY-MM-DD date in tz. */
export function dateToTs(date, tz) {
  const [y, m, d] = date.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d, 12)
  return startOfDay(guess, tz)
}

const addDays = (ts, n, tz) => startOfDay(ts + n * DAY + DAY / 2, tz)

function startOfMonth(ts, tz) {
  const p = parts(ts, tz)
  return dateToTs(`${p.year}-${p.month}-01`, tz)
}
function addMonths(ts, n, tz) {
  const p = parts(ts, tz)
  const d = new Date(Date.UTC(+p.year, +p.month - 1 + n, 1, 12))
  return dateToTs(d.toISOString().slice(0, 10), tz)
}

/**
 * Resolve a range preset. Returns {from, to, unit, label, prev:{from,to}}; `to` is exclusive.
 */
export function resolveRange(q, tz, now = Date.now(), firstTs = null) {
  const today = startOfDay(now, tz)
  const tomorrow = addDays(today, 1, tz)
  let from
  let to = tomorrow
  let unit = 'day'
  const preset = q.range || '7d'
  switch (preset) {
    case 'today':
      from = today
      unit = 'hour'
      break
    case 'yesterday':
      from = addDays(today, -1, tz)
      to = today
      unit = 'hour'
      break
    case '24h':
      from = now - DAY
      to = now
      unit = 'hour'
      break
    case '30d':
      from = addDays(today, -29, tz)
      break
    case '90d':
      from = addDays(today, -89, tz)
      break
    case '12m':
      from = addMonths(startOfMonth(now, tz), -11, tz)
      unit = 'month'
      break
    case 'all':
      from = firstTs ? startOfMonth(firstTs, tz) : addDays(today, -29, tz)
      unit = to - from > 120 * DAY ? 'month' : 'day'
      break
    case 'custom': {
      const ok = /^\d{4}-\d{2}-\d{2}$/
      if (ok.test(q.from ?? '') && ok.test(q.to ?? '')) {
        from = dateToTs(q.from, tz)
        to = addDays(dateToTs(q.to, tz), 1, tz)
        if (to <= from) to = addDays(from, 1, tz)
        const span = to - from
        unit = span <= 2 * DAY ? 'hour' : span <= 120 * DAY ? 'day' : 'month'
      } else from = addDays(today, -6, tz)
      break
    }
    default:
      from = addDays(today, -6, tz)
  }
  const span = to - from
  return { from, to, unit, preset, prev: { from: from - span, to: from } }
}

export function buckets(from, to, unit, tz) {
  const out = []
  let t = unit === 'hour' ? from : unit === 'month' ? startOfMonth(from, tz) : startOfDay(from, tz)
  while (t < to && out.length < 800) {
    const next = unit === 'hour' ? t + 3600000 : unit === 'month' ? addMonths(t, 1, tz) : addDays(t, 1, tz)
    out.push([Math.max(t, from), Math.min(next, to)])
    t = next
  }
  return out
}

function bucketIndex(bs, ts) {
  let lo = 0
  let hi = bs.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (ts < bs[mid][0]) hi = mid - 1
    else if (ts >= bs[mid][1]) lo = mid + 1
    else return mid
  }
  return -1
}

/* ── filters ───────────────────────────────────────────────── */

const FILTERS = {
  host: 's.host',
  country: 's.country',
  region: 's.region',
  city: 's.city',
  source: 's.source',
  medium: 's.medium',
  ref: 's.ref_code',
  device: 's.device',
  browser: 's.browser',
  os: 's.os',
  org: 's.org',
  visitor: 's.visitor_id',
}

/** `pageLevel`: filter page views by path directly instead of "sessions that saw this page". */
function filter(q, pageLevel = false) {
  const where = []
  const args = []
  for (const [k, col] of Object.entries(FILTERS)) {
    if (q[k]) {
      where.push(`${col} = ?`)
      args.push(String(q[k]))
    }
  }
  if (q.page) {
    where.push(pageLevel ? 'p.path = ?' : 'EXISTS (SELECT 1 FROM pageviews fp WHERE fp.session_id = s.id AND fp.path = ?)')
    args.push(String(q.page))
  }
  return { sql: where.length ? ' AND ' + where.join(' AND ') : '', args }
}

const pct = (a, b) => (b ? a / b : 0)
const percentile = (values, p) => {
  if (!values.length) return null
  const v = [...values].sort((a, b) => a - b)
  return v[Math.min(v.length - 1, Math.max(0, Math.ceil((p / 100) * v.length) - 1))]
}

export function createQueries({ db, tz = 'Australia/Sydney' }) {
  const firstTs = () => db.get('SELECT MIN(start_ts) AS t FROM sessions')?.t ?? null
  const range = (q, now) => resolveRange(q, tz, now, firstTs())

  function kpis(from, to, q) {
    const f = filter(q)
    const s = db.get(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors,
              COALESCE(SUM(s.pageviews), 0) AS pageviews,
              COALESCE(AVG(s.active_ms), 0) AS avg_active,
              COALESCE(SUM(CASE WHEN s.active_ms >= ${ENGAGED_MS} OR s.pageviews >= 2 OR s.key_events > 0 THEN 1 ELSE 0 END), 0) AS engaged,
              COALESCE(SUM(s.key_events), 0) AS key_events,
              COUNT(DISTINCT CASE WHEN s.is_new = 0 THEN s.visitor_id END) AS returners
       FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql}`,
      from, to, ...f.args,
    )
    const scroll = db.get(
      `SELECT COALESCE(AVG(p.scroll_pct), 0) AS scroll FROM pageviews p JOIN sessions s ON s.id = p.session_id
       WHERE p.ts >= ? AND p.ts < ?${filter(q, true).sql}`,
      from, to, ...filter(q, true).args,
    )
    return {
      visitors: s.visitors,
      sessions: s.sessions,
      pageviews: s.pageviews,
      pagesPerSession: pct(s.pageviews, s.sessions),
      avgActive: s.avg_active,
      bounceRate: s.sessions ? 1 - s.engaged / s.sessions : 0,
      returningRate: pct(s.returners, s.visitors),
      keyEvents: s.key_events,
      avgScroll: scroll.scroll,
    }
  }

  function series(r, q) {
    const bs = buckets(r.from, r.to, r.unit, tz)
    const f = filter(q, true)
    const rows = db.all(
      `SELECT p.ts, p.visitor_id, p.session_id FROM pageviews p JOIN sessions s ON s.id = p.session_id
       WHERE p.ts >= ? AND p.ts < ?${f.sql}`,
      r.from, r.to, ...f.args,
    )
    const pv = bs.map(() => 0)
    const vis = bs.map(() => new Set())
    const ses = bs.map(() => new Set())
    for (const row of rows) {
      const i = bucketIndex(bs, row.ts)
      if (i < 0) continue
      pv[i] += 1
      vis[i].add(row.visitor_id)
      ses[i].add(row.session_id)
    }
    return bs.map(([t], i) => ({ t, pageviews: pv[i], visitors: vis[i].size, sessions: ses[i].size }))
  }

  function top(sqlCol, r, q, { limit = 10, where = '', extra = '' } = {}) {
    const f = filter(q)
    return db.all(
      `SELECT ${sqlCol} AS name, COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors,
              AVG(s.active_ms) AS avg_active,
              AVG(CASE WHEN s.active_ms >= ${ENGAGED_MS} OR s.pageviews >= 2 OR s.key_events > 0 THEN 0.0 ELSE 1.0 END) AS bounce
              ${extra}
       FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql} ${where}
       GROUP BY name ORDER BY sessions DESC LIMIT ?`,
      r.from, r.to, ...f.args, limit,
    )
  }

  function pages(r, q, limit = 100) {
    const f = filter(q, true)
    const rows = db.all(
      `SELECT p.path AS path, MAX(p.title) AS title, COUNT(*) AS views, COUNT(DISTINCT p.visitor_id) AS visitors,
              AVG(p.active_ms) AS avg_active, AVG(p.scroll_pct) AS avg_scroll,
              SUM(CASE WHEN p.seq = 1 THEN 1 ELSE 0 END) AS entries,
              SUM(CASE WHEN p.path = s.exit_path AND p.seq = s.pageviews THEN 1 ELSE 0 END) AS exits
       FROM pageviews p JOIN sessions s ON s.id = p.session_id
       WHERE p.ts >= ? AND p.ts < ?${f.sql}
       GROUP BY p.path ORDER BY views DESC LIMIT ?`,
      r.from, r.to, ...f.args, limit,
    )
    return rows.map((x) => ({ ...x, exitRate: pct(x.exits, x.views) }))
  }

  function elements(r, q, { path = null, limit = 200 } = {}) {
    const f = filter(q, true)
    const views = db.all(
      `SELECT p.path AS path, COUNT(*) AS n FROM pageviews p JOIN sessions s ON s.id = p.session_id
       WHERE p.ts >= ? AND p.ts < ?${f.sql} ${path ? 'AND p.path = ?' : ''} GROUP BY p.path`,
      r.from, r.to, ...f.args, ...(path ? [path] : []),
    )
    const totals = Object.fromEntries(views.map((v) => [v.path, v.n]))
    const rows = db.all(
      `SELECT p.path AS path, e.key AS key, COUNT(*) AS seen, SUM(e.ms) AS total_ms, AVG(e.ms) AS avg_ms, AVG(e.first_ms) AS avg_first
       FROM element_views e JOIN pageviews p ON p.id = e.pageview_id JOIN sessions s ON s.id = p.session_id
       WHERE p.ts >= ? AND p.ts < ? AND e.ms > 0${f.sql} ${path ? 'AND p.path = ?' : ''}
       GROUP BY p.path, e.key ORDER BY total_ms DESC LIMIT ?`,
      r.from, r.to, ...f.args, ...(path ? [path] : []), limit,
    )
    return rows.map((x) => ({ ...x, reach: pct(x.seen, totals[x.path] ?? 0), views: totals[x.path] ?? 0 }))
  }

  function eventsBreakdown(r, q, { name = null, limit = 50 } = {}) {
    const f = filter(q, true)
    if (name) {
      return db.all(
        `SELECT ev.label AS label, COUNT(*) AS count, COUNT(DISTINCT ev.session_id) AS sessions, COUNT(DISTINCT ev.visitor_id) AS visitors, MAX(ev.ts) AS last_ts
         FROM events ev JOIN sessions s ON s.id = ev.session_id JOIN pageviews p ON p.id = ev.pageview_id
         WHERE ev.ts >= ? AND ev.ts < ? AND ev.name = ?${f.sql}
         GROUP BY ev.label ORDER BY count DESC LIMIT ?`,
        r.from, r.to, name, ...f.args, limit,
      )
    }
    return db.all(
      `SELECT ev.name AS name, COUNT(*) AS count, COUNT(DISTINCT ev.session_id) AS sessions, COUNT(DISTINCT ev.visitor_id) AS visitors, MAX(ev.ts) AS last_ts
       FROM events ev JOIN sessions s ON s.id = ev.session_id JOIN pageviews p ON p.id = ev.pageview_id
       WHERE ev.ts >= ? AND ev.ts < ?${f.sql}
       GROUP BY ev.name ORDER BY count DESC LIMIT ?`,
      r.from, r.to, ...f.args, limit,
    )
  }

  function heatmap(r, q) {
    const f = filter(q)
    const rows = db.all(`SELECT s.start_ts AS t FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql}`, r.from, r.to, ...f.args)
    const grid = Array.from({ length: 7 }, () => Array(24).fill(0))
    const offsets = new Map()
    for (const { t } of rows) {
      const h = Math.floor(t / 3600000)
      let off = offsets.get(h)
      if (off === undefined) {
        off = tzOffset(h * 3600000, tz)
        offsets.set(h, off)
      }
      const local = new Date(t + off)
      grid[(local.getUTCDay() + 6) % 7][local.getUTCHours()] += 1
    }
    return grid
  }

  function cities(r, q, limit = 100) {
    const f = filter(q)
    return db.all(
      `SELECT s.city AS name, MAX(s.region) AS region, MAX(s.country) AS country, AVG(s.lat) AS lat, AVG(s.lon) AS lon,
              COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors
       FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ? AND s.city IS NOT NULL${f.sql}
       GROUP BY s.city, s.country ORDER BY sessions DESC LIMIT ?`,
      r.from, r.to, ...f.args, limit,
    )
  }

  return {
    tz,
    range,

    overview(q, now = Date.now()) {
      const r = range(q, now)
      const live = db.get('SELECT COUNT(*) AS n FROM sessions WHERE end_ts >= ?', now - 5 * 60000).n
      return {
        range: r,
        tz,
        live,
        kpis: kpis(r.from, r.to, q),
        prev: kpis(r.prev.from, r.prev.to, q),
        series: series(r, q),
        prevSeries: series({ from: r.prev.from, to: r.prev.to, unit: r.unit }, q),
        pages: pages(r, q, 8),
        sources: top('s.source', r, q, { limit: 8 }),
        countries: top('s.country', r, q, { limit: 8, extra: ', MAX(s.country_name) AS label' }),
        cities: cities(r, q, 60),
        orgs: top('s.org', r, q, { limit: 8, where: 'AND s.org IS NOT NULL' }),
        devices: top('s.device', r, q, { limit: 4 }),
        events: eventsBreakdown(r, q, { limit: 8 }),
        heatmap: heatmap(r, q),
      }
    },

    live(now = Date.now()) {
      const since = now - 5 * 60000
      const sessions = db.all(
        `SELECT s.id, s.visitor_id, v.label AS visitor_label, s.start_ts, s.end_ts, s.pageviews, s.active_ms, s.exit_path AS path,
                s.source, s.country, s.country_name, s.city, s.org, s.device, s.browser, s.os, s.is_new
         FROM sessions s LEFT JOIN visitors v ON v.id = s.visitor_id
         WHERE s.end_ts >= ? ORDER BY s.end_ts DESC LIMIT 50`,
        since,
      )
      const recent = db.all(
        `SELECT 'view' AS kind, p.ts, p.path, p.title AS label, NULL AS name, p.session_id, s.city, s.country, s.org
         FROM pageviews p JOIN sessions s ON s.id = p.session_id WHERE p.ts >= ?
         UNION ALL
         SELECT 'event' AS kind, ev.ts, ev.path, ev.label, ev.name, ev.session_id, s.city, s.country, s.org
         FROM events ev JOIN sessions s ON s.id = ev.session_id WHERE ev.ts >= ?
         ORDER BY ts DESC LIMIT 60`,
        now - 60 * 60000, now - 60 * 60000,
      )
      const perMinute = db.all('SELECT (ts / 60000) AS m, COUNT(*) AS n FROM pageviews WHERE ts >= ? GROUP BY m', now - 30 * 60000)
      return { now, sessions, recent, perMinute }
    },

    pages(q, now = Date.now()) {
      const r = range(q, now)
      return { range: r, pages: pages(r, q, 200) }
    },

    page(q, now = Date.now()) {
      const r = range(q, now)
      const path = String(q.path ?? '/')
      const pq = { ...q, page: path }
      const f = filter(pq, true)
      const summary = db.get(
        `SELECT COUNT(*) AS views, COUNT(DISTINCT p.visitor_id) AS visitors, AVG(p.active_ms) AS avg_active, AVG(p.scroll_pct) AS avg_scroll,
                SUM(CASE WHEN p.seq = 1 THEN 1 ELSE 0 END) AS entries, MAX(p.title) AS title
         FROM pageviews p JOIN sessions s ON s.id = p.session_id WHERE p.ts >= ? AND p.ts < ?${f.sql}`,
        r.from, r.to, ...f.args,
      )
      const scroll = db.all(
        `SELECT CASE WHEN p.scroll_pct >= 90 THEN 90 WHEN p.scroll_pct >= 75 THEN 75 WHEN p.scroll_pct >= 50 THEN 50 WHEN p.scroll_pct >= 25 THEN 25 ELSE 0 END AS b, COUNT(*) AS n
         FROM pageviews p JOIN sessions s ON s.id = p.session_id WHERE p.ts >= ? AND p.ts < ?${f.sql} GROUP BY b`,
        r.from, r.to, ...f.args,
      )
      const next = db.all(
        `SELECT n.path AS path, COUNT(*) AS n FROM pageviews p JOIN pageviews n ON n.session_id = p.session_id AND n.seq = p.seq + 1
         JOIN sessions s ON s.id = p.session_id WHERE p.ts >= ? AND p.ts < ?${f.sql} GROUP BY n.path ORDER BY n DESC LIMIT 10`,
        r.from, r.to, ...f.args,
      )
      const prevPages = db.all(
        `SELECT pr.path AS path, COUNT(*) AS n FROM pageviews p JOIN pageviews pr ON pr.session_id = p.session_id AND pr.seq = p.seq - 1
         JOIN sessions s ON s.id = p.session_id WHERE p.ts >= ? AND p.ts < ?${f.sql} GROUP BY pr.path ORDER BY n DESC LIMIT 10`,
        r.from, r.to, ...f.args,
      )
      const entrySources = db.all(
        `SELECT s.source AS name, COUNT(*) AS sessions FROM pageviews p JOIN sessions s ON s.id = p.session_id
         WHERE p.seq = 1 AND p.ts >= ? AND p.ts < ?${f.sql} GROUP BY s.source ORDER BY sessions DESC LIMIT 10`,
        r.from, r.to, ...f.args,
      )
      return {
        range: r,
        path,
        summary,
        series: series(r, pq),
        elements: elements(r, q, { path }),
        scroll,
        events: db.all(
          `SELECT ev.name AS name, ev.label AS label, COUNT(*) AS count, COUNT(DISTINCT ev.session_id) AS sessions
           FROM events ev JOIN pageviews p ON p.id = ev.pageview_id JOIN sessions s ON s.id = ev.session_id
           WHERE ev.ts >= ? AND ev.ts < ?${f.sql} GROUP BY ev.name, ev.label ORDER BY count DESC LIMIT 40`,
          r.from, r.to, ...f.args,
        ),
        next,
        prev: prevPages,
        entrySources,
      }
    },

    elements(q, now = Date.now()) {
      const r = range(q, now)
      return { range: r, elements: elements(r, q, { limit: 300 }) }
    },

    sources(q, now = Date.now()) {
      const r = range(q, now)
      const f = filter(q)
      return {
        range: r,
        sources: top('s.source', r, q, { limit: 50, extra: ', MAX(s.medium) AS medium, SUM(s.key_events) AS key_events' }),
        mediums: top('s.medium', r, q, { limit: 20 }),
        referrers: db.all(
          `SELECT s.referrer AS name, COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors FROM sessions s
           WHERE s.start_ts >= ? AND s.start_ts < ? AND s.referrer IS NOT NULL${f.sql} GROUP BY s.referrer ORDER BY sessions DESC LIMIT 50`,
          r.from, r.to, ...f.args,
        ),
        campaigns: db.all(
          `SELECT COALESCE(s.campaign, s.ref_code) AS name, MAX(s.source) AS source, MAX(s.medium) AS medium, COUNT(*) AS sessions,
                  COUNT(DISTINCT s.visitor_id) AS visitors, MAX(s.start_ts) AS last_ts
           FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ? AND (s.campaign IS NOT NULL OR s.ref_code IS NOT NULL)${f.sql}
           GROUP BY name ORDER BY sessions DESC LIMIT 50`,
          r.from, r.to, ...f.args,
        ),
        entries: db.all(
          `SELECT s.entry_path AS name, COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors FROM sessions s
           WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql} GROUP BY s.entry_path ORDER BY sessions DESC LIMIT 20`,
          r.from, r.to, ...f.args,
        ),
      }
    },

    audience(q, now = Date.now()) {
      const r = range(q, now)
      const f = filter(q)
      return {
        range: r,
        countries: top('s.country', r, q, { limit: 100, extra: ', MAX(s.country_name) AS label' }),
        regions: top("COALESCE(s.region, '—') || ' · ' || COALESCE(s.country, '')", r, q, { limit: 50, where: 'AND s.region IS NOT NULL' }),
        cities: cities(r, q, 200),
        orgs: db.all(
          `SELECT s.org AS name, MAX(s.asn) AS asn, COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors,
                  SUM(s.pageviews) AS pageviews, SUM(s.active_ms) AS active_ms, MAX(s.end_ts) AS last_ts,
                  GROUP_CONCAT(DISTINCT s.city) AS cities
           FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ? AND s.org IS NOT NULL${f.sql}
           GROUP BY s.org ORDER BY last_ts DESC LIMIT 200`,
          r.from, r.to, ...f.args,
        ),
        languages: top('s.lang', r, q, { limit: 20 }),
        timezones: top('s.tz', r, q, { limit: 20 }),
        newVsReturning: db.all(
          `SELECT CASE WHEN s.is_new = 1 THEN 'New' ELSE 'Returning' END AS name, COUNT(*) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors
           FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql} GROUP BY name`,
          r.from, r.to, ...f.args,
        ),
      }
    },

    tech(q, now = Date.now()) {
      const r = range(q, now)
      return {
        range: r,
        browsers: top("s.browser || COALESCE(' ' || s.browser_version, '')", r, q, { limit: 30 }),
        browserFamilies: top('s.browser', r, q, { limit: 12 }),
        os: top("s.os || COALESCE(' ' || s.os_version, '')", r, q, { limit: 30 }),
        devices: top('s.device', r, q, { limit: 5 }),
        screens: top('s.screen', r, q, { limit: 20, where: 'AND s.screen IS NOT NULL' }),
        themes: top('s.theme', r, q, { limit: 5, where: 'AND s.theme IS NOT NULL' }),
      }
    },

    events(q, now = Date.now()) {
      const r = range(q, now)
      return { range: r, events: eventsBreakdown(r, q, { limit: 100 }), labels: q.name ? eventsBreakdown(r, q, { name: String(q.name), limit: 200 }) : [] }
    },

    vitals(q, now = Date.now()) {
      const r = range(q, now)
      const f = filter(q, true)
      const rows = db.all(
        `SELECT p.path, p.lcp, p.cls, p.inp, p.fcp, p.ttfb, s.device FROM pageviews p JOIN sessions s ON s.id = p.session_id
         WHERE p.ts >= ? AND p.ts < ?${f.sql}`,
        r.from, r.to, ...f.args,
      )
      const metrics = ['lcp', 'cls', 'inp', 'fcp', 'ttfb']
      const summarize = (list) => {
        const out = { n: list.length }
        for (const m of metrics) {
          const vals = list.map((x) => x[m]).filter((v) => v !== null && v !== undefined)
          out[m] = { p75: percentile(vals, 75), n: vals.length }
        }
        return out
      }
      const byPath = new Map()
      for (const row of rows) {
        if (!byPath.has(row.path)) byPath.set(row.path, [])
        byPath.get(row.path).push(row)
      }
      const byDevice = new Map()
      for (const row of rows) {
        if (!byDevice.has(row.device)) byDevice.set(row.device, [])
        byDevice.get(row.device).push(row)
      }
      const errors = db.all(
        `SELECT ev.label AS message, COUNT(*) AS count, COUNT(DISTINCT ev.session_id) AS sessions, MAX(ev.ts) AS last_ts,
                GROUP_CONCAT(DISTINCT ev.path) AS paths, MAX(ev.props) AS props
         FROM events ev WHERE ev.name = 'js_error' AND ev.ts >= ? AND ev.ts < ? GROUP BY ev.label ORDER BY count DESC LIMIT 50`,
        r.from, r.to,
      )
      return {
        range: r,
        overall: summarize(rows),
        pages: [...byPath].map(([path, list]) => ({ path, ...summarize(list) })).sort((a, b) => b.n - a.n),
        devices: [...byDevice].map(([device, list]) => ({ device, ...summarize(list) })),
        errors,
      }
    },

    sessions(q, now = Date.now()) {
      const r = range(q, now)
      const f = filter(q)
      const limit = Math.min(200, Math.max(1, Number(q.limit) || 50))
      const offset = Math.max(0, Number(q.offset) || 0)
      const total = db.get(`SELECT COUNT(*) AS n FROM sessions s WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql}`, r.from, r.to, ...f.args).n
      const rows = db.all(
        `SELECT s.*, v.label AS visitor_label FROM sessions s LEFT JOIN visitors v ON v.id = s.visitor_id
         WHERE s.start_ts >= ? AND s.start_ts < ?${f.sql} ORDER BY s.start_ts DESC LIMIT ? OFFSET ?`,
        r.from, r.to, ...f.args, limit, offset,
      )
      return { range: r, total, offset, limit, sessions: rows }
    },

    session(id) {
      const s = db.get('SELECT s.*, v.label AS visitor_label, v.note AS visitor_note FROM sessions s LEFT JOIN visitors v ON v.id = s.visitor_id WHERE s.id = ?', id)
      if (!s) return null
      const pages = db.all('SELECT * FROM pageviews WHERE session_id = ? ORDER BY seq', id)
      const els = db.all(
        'SELECT e.* FROM element_views e JOIN pageviews p ON p.id = e.pageview_id WHERE p.session_id = ? AND e.ms > 0 ORDER BY e.ms DESC',
        id,
      )
      const evs = db.all('SELECT * FROM events WHERE session_id = ? ORDER BY ts, seq', id)
      return {
        session: s,
        pages: pages.map((p) => ({
          ...p,
          elements: els.filter((e) => e.pageview_id === p.id),
          events: evs.filter((e) => e.pageview_id === p.id),
        })),
        otherSessions: db.get('SELECT COUNT(*) AS n FROM sessions WHERE visitor_id = ?', s.visitor_id).n - 1,
      }
    },

    visitors(q, now = Date.now()) {
      const r = range(q, now)
      const f = filter(q)
      const limit = Math.min(200, Math.max(1, Number(q.limit) || 50))
      const offset = Math.max(0, Number(q.offset) || 0)
      const where = `s.start_ts >= ? AND s.start_ts < ?${f.sql}`
      const total = db.get(`SELECT COUNT(DISTINCT s.visitor_id) AS n FROM sessions s WHERE ${where}`, r.from, r.to, ...f.args).n
      const rows = db.all(
        `SELECT v.id, v.label, v.note, v.first_ts, v.last_ts, v.first_source, v.anon,
                COUNT(s.id) AS sessions, SUM(s.pageviews) AS pageviews, SUM(s.active_ms) AS active_ms, SUM(s.key_events) AS key_events,
                (SELECT COUNT(*) FROM sessions a WHERE a.visitor_id = v.id) AS all_sessions,
                (SELECT city FROM sessions l WHERE l.visitor_id = v.id ORDER BY l.start_ts DESC LIMIT 1) AS city,
                (SELECT country FROM sessions l WHERE l.visitor_id = v.id ORDER BY l.start_ts DESC LIMIT 1) AS country,
                (SELECT org FROM sessions l WHERE l.visitor_id = v.id ORDER BY l.start_ts DESC LIMIT 1) AS org,
                (SELECT device || ' · ' || browser || ' · ' || os FROM sessions l WHERE l.visitor_id = v.id ORDER BY l.start_ts DESC LIMIT 1) AS tech
         FROM sessions s JOIN visitors v ON v.id = s.visitor_id
         WHERE ${where} GROUP BY v.id ORDER BY MAX(s.end_ts) DESC LIMIT ? OFFSET ?`,
        r.from, r.to, ...f.args, limit, offset,
      )
      return { range: r, total, offset, limit, visitors: rows }
    },

    visitor(id) {
      const v = db.get('SELECT * FROM visitors WHERE id = ?', id)
      if (!v) return null
      const sessions = db.all('SELECT * FROM sessions WHERE visitor_id = ? ORDER BY start_ts DESC LIMIT 200', id)
      const totals = db.get(
        'SELECT COUNT(*) AS sessions, SUM(pageviews) AS pageviews, SUM(active_ms) AS active_ms, SUM(key_events) AS key_events FROM sessions WHERE visitor_id = ?',
        id,
      )
      const topPages = db.all(
        'SELECT path, COUNT(*) AS views, SUM(active_ms) AS active_ms FROM pageviews WHERE visitor_id = ? GROUP BY path ORDER BY active_ms DESC LIMIT 20',
        id,
      )
      const keyEvents = db.all(
        `SELECT name, label, ts, path FROM events WHERE visitor_id = ? AND name IN (${KEY_EVENTS}) ORDER BY ts DESC LIMIT 50`,
        id,
      )
      return { visitor: v, totals, sessions, topPages, keyEvents }
    },

    /** Every site host seen, for the host picker (live site vs test.munjal.dev). */
    hosts() {
      return db.all('SELECT host AS name, COUNT(*) AS sessions FROM sessions WHERE host IS NOT NULL GROUP BY host ORDER BY sessions DESC LIMIT 20')
    },

    links(now = Date.now()) {
      return db.all(
        `SELECT l.*, COUNT(s.id) AS sessions, COUNT(DISTINCT s.visitor_id) AS visitors, MAX(s.start_ts) AS last_ts,
                SUM(CASE WHEN s.start_ts >= ? THEN 1 ELSE 0 END) AS sessions_30d
         FROM links l LEFT JOIN sessions s ON s.ref_code = l.code GROUP BY l.code ORDER BY l.created_ts DESC`,
        now - 30 * DAY,
      )
    },

    exportRows(type, q, now = Date.now()) {
      const r = range(q, now)
      if (type === 'sessions') {
        return db.all(
          `SELECT id, visitor_id, start_ts, end_ts, host, entry_path, exit_path, pageviews, active_ms, events, key_events, is_new, source, medium, campaign,
                  ref_code, referrer, country, region, city, org, asn, browser, browser_version, os, os_version, device, screen, lang, tz, theme
           FROM sessions WHERE start_ts >= ? AND start_ts < ? ORDER BY start_ts`,
          r.from, r.to,
        )
      }
      if (type === 'events') {
        return db.all('SELECT ts, session_id, visitor_id, pageview_id, path, name, label, value, props FROM events WHERE ts >= ? AND ts < ? ORDER BY ts', r.from, r.to)
      }
      if (type === 'elements') {
        return db.all(
          `SELECT p.ts, p.path, p.session_id, e.key, e.ms, e.first_ms FROM element_views e JOIN pageviews p ON p.id = e.pageview_id
           WHERE p.ts >= ? AND p.ts < ? ORDER BY p.ts`,
          r.from, r.to,
        )
      }
      return db.all(
        `SELECT id, session_id, visitor_id, ts, end_ts, seq, path, title, referrer, active_ms, scroll_pct, clicks, vw, vh, lcp, cls, inp, fcp, ttfb, load_ms
         FROM pageviews WHERE ts >= ? AND ts < ? ORDER BY ts`,
        r.from, r.to,
      )
    },
  }
}
