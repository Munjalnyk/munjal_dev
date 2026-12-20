/*
 * First-party analytics for munjal.dev. Sends to /api/e on the same origin,
 * served by the analytics server in /analytics. No third-party scripts,
 * no cookies.
 *
 * What it records per page view:
 *  - the page, referrer, campaign/ref code, screen, language, time zone
 *  - engaged time (tab visible and input in the last minute, or a video playing)
 *  - deepest scroll point
 *  - time each section (section[id]) and tagged element ([data-track-view]) spent on screen
 *  - clicks: links out, downloads, email/phone links, buttons, [data-track] elements
 *  - video plays and progress, JavaScript errors, Core Web Vitals
 *
 * Visitors who send Do Not Track or Global Privacy Control are counted
 * without a stored id. Add ?notrack=1 to any URL to stop tracking in that
 * browser (the owner's own visits); ?notrack=0 turns it back on.
 */

type Json = Record<string, unknown>
type El = { ms: number; first: number | null }

const ENDPOINT = '/api/e'
const HOSTS = ['munjal.dev', 'www.munjal.dev', 'test.munjal.dev']
const SESSION_MS = 30 * 60 * 1000
const IDLE_MS = 60 * 1000
const HEARTBEAT_MS = 15 * 1000
const MAX_ERRORS = 5
const K = { vid: 'mn_vid', sid: 'mn_sid', optout: 'mn_notrack', off: 'mn_an_off' }
const CAMPAIGN = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
const DOWNLOAD_EXT = /\.(pdf|zip|vcf|csv|xlsx?|docx?|pptx?|step|stp|kicad_\w+|gbr|mp4|mov)$/i

let on = false
let anon = false
let vid: string | null = null
let sid = ''

// per page view
let pid = ''
let t0 = 0
let pageStart = 0
let pv: Json = {}
let pvAcked = false
let activeMs = 0
let lastTick = 0
let lastInput = 0
let maxScroll = 0
let clicks = 0
let seq = 0
let dirty = true
let errors = 0
let lastFinal = 0
const elements = new Map<string, El>()
const tracked = new Map<Element, string>()
const queue: Json[] = []
const vitals: Record<string, number> = {}
const playing = new Set<HTMLVideoElement>()
const wiredVideos = new WeakSet<HTMLVideoElement>()

const store = (s: Storage | null, k: string, v?: string | null) => {
  try {
    if (!s) return null
    if (v === undefined) return s.getItem(k)
    if (v === null) s.removeItem(k)
    else s.setItem(k, v)
  } catch {
    /* storage blocked: fall back to per-page ids */
  }
  return null
}
const local = () => (typeof localStorage === 'undefined' ? null : localStorage)
const sessionStore = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage)

function rid() {
  const a = new Uint8Array(16)
  crypto.getRandomValues(a)
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const text = (el: Element | null, max = 80) =>
  (el?.getAttribute('aria-label') || el?.getAttribute('title') || el?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Turn tracking off in this browser (true) or back on (false). Off also forgets this browser's ids. */
export function setOptOut(off: boolean) {
  store(local(), K.optout, off ? '1' : null)
  if (off) {
    on = false
    store(local(), K.vid, null)
    store(local(), K.sid, null)
    store(sessionStore(), K.sid, null)
  }
}
export const isOptedOut = () => store(local(), K.optout) === '1'

/** What the privacy page shows about this browser */
export function trackingState() {
  const nav = typeof navigator === 'undefined' ? null : (navigator as Navigator & { globalPrivacyControl?: boolean })
  return {
    optedOut: isOptedOut(),
    anonymous: !!nav && (nav.doNotTrack === '1' || nav.globalPrivacyControl === true),
    visitorId: store(local(), K.vid),
  }
}

/** Record a custom event, e.g. track('palette_open') or track('filter', 'Embedded'). */
export function track(name: string, label?: string, value?: number, props?: Json) {
  customEvents += 1
  record(name, label, value, props)
}

function record(name: string, label?: string, value?: number, props?: Json, at = Date.now()) {
  if (!on || !pid) return
  queue.push({ i: ++seq, pid, n: name, l: label?.slice(0, 300), v: value, p: props, at })
  dirty = true
  if (queue.length >= 20) void send()
}

/* A plain button click or in-page jump is kept only if the page doesn't record something more
   specific for it straight after (a filter, a copied snippet, an opened project): one click,
   one event. */
const CLICK_WAIT_MS = 1500
type PendingClick = { name: string; label: string; at: number; mark: number; timer: number }
let customEvents = 0
const pendingClicks = new Set<PendingClick>()

function plainClick(name: string, label: string) {
  const c: PendingClick = { name, label, at: Date.now(), mark: customEvents, timer: 0 }
  c.timer = window.setTimeout(() => settleClick(c), CLICK_WAIT_MS)
  pendingClicks.add(c)
}

function settleClick(c: PendingClick) {
  if (!pendingClicks.delete(c)) return
  clearTimeout(c.timer)
  if (customEvents === c.mark) record(c.name, c.label, undefined, undefined, c.at)
}

const settleClicks = () => pendingClicks.forEach(settleClick)

function sessionId(fresh: boolean) {
  const s = anon ? sessionStore() : local()
  const now = Date.now()
  let cur: { id: string; t: number } | null = null
  try {
    cur = JSON.parse(store(s, K.sid) ?? 'null')
  } catch {
    cur = null
  }
  if (!cur || fresh || now - cur.t > SESSION_MS || !/^[\w-]{8,64}$/.test(cur.id)) cur = { id: rid(), t: now }
  cur.t = now
  store(s, K.sid, JSON.stringify(cur))
  return cur.id
}

function touchSession() {
  const s = anon ? sessionStore() : local()
  store(s, K.sid, JSON.stringify({ id: sid, t: Date.now() }))
}

function startPage() {
  settleClicks()
  pid = rid()
  t0 = Date.now()
  pageStart = performance.now()
  lastTick = pageStart
  lastInput = pageStart
  activeMs = 0
  maxScroll = 0
  clicks = 0
  seq = 0
  errors = 0
  pvAcked = false
  dirty = true
  elements.clear()
  for (const k of Object.keys(vitals)) delete vitals[k]

  const url = new URL(location.href)
  const q: Record<string, string> = {}
  for (const k of CAMPAIGN) {
    const v = url.searchParams.get(k)
    if (v) q[k] = v.slice(0, 120)
  }
  // a campaign or ref link always starts a fresh session, so it gets the credit
  sid = sessionId(Object.keys(q).length > 0)

  // keep shared URLs clean: drop the tracking parameters once they are read
  let cleaned = false
  for (const k of [...CAMPAIGN, 'notrack']) {
    if (url.searchParams.has(k)) {
      url.searchParams.delete(k)
      cleaned = true
    }
  }
  if (cleaned) history.replaceState(history.state, '', url.pathname + url.search + url.hash)

  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  const uad = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[]; mobile?: boolean; platform?: string } }).userAgentData
  pv = {
    pid,
    t0,
    host: location.hostname,
    path: location.pathname,
    title: document.title.slice(0, 200),
    ref: document.referrer || undefined,
    q: Object.keys(q).length ? q : undefined,
    sw: screen.width,
    sh: screen.height,
    vw: innerWidth,
    vh: innerHeight,
    dpr: devicePixelRatio,
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    theme: document.documentElement.classList.contains('light') ? 'light' : 'dark',
    touch: navigator.maxTouchPoints || 0,
    hints: uad ? { brands: uad.brands?.map((b) => b.brand), mobile: uad.mobile, platform: uad.platform } : undefined,
    nav: nav ? { ttfb: Math.round(nav.responseStart), load: nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : undefined } : undefined,
  }
  scan()
  onScroll()
}

/* ── engaged time and element visibility ──────────────────── */

function tick() {
  const now = performance.now()
  const dt = Math.min(now - lastTick, 5000)
  lastTick = now
  if (document.visibilityState !== 'visible') return
  if (!playing.size && now - lastInput > IDLE_MS) return
  activeMs += dt
  dirty = true
  const vh = innerHeight
  for (const [node, key] of tracked) {
    if (!node.isConnected) {
      tracked.delete(node)
      continue
    }
    const r = node.getBoundingClientRect()
    if (!r.height) continue
    const seen = Math.min(r.bottom, vh) - Math.max(r.top, 0)
    // on screen = at least half of it is visible, or it fills at least half the screen
    if (seen > 0 && seen >= Math.min(r.height, vh) * 0.5) bump(key, dt, now)
  }
  for (const v of playing) bump(`video:${videoName(v)}`, dt, now)
}

function bump(key: string, dt: number, now: number) {
  let e = elements.get(key)
  if (!e) {
    if (elements.size >= 80) return
    e = { ms: 0, first: null }
    elements.set(key, e)
  }
  if (e.first === null) e.first = Math.round(now - pageStart)
  e.ms += dt
}

function scan() {
  for (const node of document.querySelectorAll('section[id], [data-track-view]')) {
    if (tracked.has(node)) continue
    const key = (node as HTMLElement).dataset.trackView || `#${node.id}`
    tracked.set(node, key.slice(0, 80))
  }
  for (const v of document.querySelectorAll('video')) wireVideo(v)
}

function onScroll() {
  const doc = document.documentElement
  const h = doc.scrollHeight
  if (h > 0) {
    const pctSeen = Math.min(100, Math.round(((scrollY + innerHeight) / h) * 100))
    if (pctSeen > maxScroll) {
      maxScroll = pctSeen
      dirty = true
    }
  }
}

/* ── clicks ───────────────────────────────────────────────── */

function onClick(e: MouseEvent) {
  // a.click() from code (the vCard download) is tracked where it happens
  if (!e.isTrusted) return
  clicks += 1
  lastInput = performance.now()
  dirty = true
  const target = e.target as Element | null
  if (!target?.closest) return

  const tagged = target.closest<HTMLElement>('[data-track]')
  if (tagged) {
    record(tagged.dataset.track!, tagged.dataset.trackLabel ?? text(tagged))
    return
  }

  const a = target.closest<HTMLAnchorElement>('a[href]')
  if (a) {
    let url: URL
    try {
      url = new URL(a.href, location.href)
    } catch {
      return
    }
    if (url.protocol === 'mailto:') record('email_click', url.pathname)
    else if (url.protocol === 'tel:') record('phone_click', url.pathname)
    else if (url.origin === location.origin && (a.hasAttribute('download') || DOWNLOAD_EXT.test(url.pathname))) {
      const file = decodeURIComponent(url.pathname.split('/').pop() ?? url.pathname)
      record(/\.vcf$/i.test(file) ? 'vcard_download' : 'download', file)
    } else if (url.origin !== location.origin) record('outbound', (url.host + url.pathname).replace(/\/$/, ''))
    else if (url.pathname !== location.pathname) record('nav', url.pathname + url.hash)
    else if (url.hash) plainClick('jump', url.hash)
    return
  }

  const button = target.closest('button, [role="button"], summary')
  if (button) plainClick('ui_click', text(button))
}

/* ── video ────────────────────────────────────────────────── */

const videoName = (v: HTMLVideoElement) => (v.currentSrc || v.src || 'video').split('/').pop()!.split('?')[0].slice(0, 60)

function wireVideo(v: HTMLVideoElement) {
  if (wiredVideos.has(v)) return
  wiredVideos.add(v)
  const marks = new Set<number>()
  // muted looping clips are decoration, not something the visitor chose to watch
  const ambient = () => v.muted && v.loop
  v.addEventListener('play', () => {
    if (ambient()) return
    playing.add(v)
    record('video_play', videoName(v))
  })
  const stop = () => playing.delete(v)
  v.addEventListener('pause', stop)
  v.addEventListener('ended', () => {
    stop()
    if (!ambient() && !marks.has(100)) {
      marks.add(100)
      record('video_progress', videoName(v), 100)
    }
  })
  v.addEventListener('timeupdate', () => {
    if (ambient() || !v.duration) return
    const p = (v.currentTime / v.duration) * 100
    for (const m of [25, 50, 75]) {
      if (p >= m && !marks.has(m)) {
        marks.add(m)
        record('video_progress', videoName(v), m)
      }
    }
  })
}

/* ── web vitals ───────────────────────────────────────────── */

function observe(type: string, cb: (e: PerformanceEntry & Json) => void, extra: Json = {}) {
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((e) => cb(e as PerformanceEntry & Json))).observe({
      type,
      buffered: true,
      ...extra,
    } as PerformanceObserverInit)
  } catch {
    /* not supported in this browser */
  }
}

function watchVitals() {
  observe('largest-contentful-paint', (e) => (vitals.lcp = Math.round(e.startTime)))
  observe('paint', (e) => {
    if (e.name === 'first-contentful-paint') vitals.fcp = Math.round(e.startTime)
  })
  // CLS: the worst burst of layout shifts (gaps < 1 s, burst < 5 s)
  let burst = 0
  let first = 0
  let last = 0
  let worst = 0
  observe('layout-shift', (e) => {
    if (e.hadRecentInput) return
    const t = e.startTime
    if (burst && t - last < 1000 && t - first < 5000) burst += e.value as number
    else {
      burst = e.value as number
      first = t
    }
    last = t
    worst = Math.max(worst, burst)
    vitals.cls = Math.round(worst * 10000) / 10000
  })
  // INP: the slowest interaction (fine for the few interactions a portfolio visit has)
  observe(
    'event',
    (e) => {
      if (e.interactionId) vitals.inp = Math.max(vitals.inp ?? 0, Math.round(e.duration))
    },
    { durationThreshold: 40 },
  )
}

/* ── sending ──────────────────────────────────────────────── */

function body(): Json {
  tick()
  const el: Record<string, number> = {}
  const first: Record<string, number> = {}
  for (const [k, e] of elements) {
    el[k] = Math.round(e.ms)
    if (e.first !== null) first[k] = e.first
  }
  const ev = queue.splice(0, queue.length)
  const out: Json = {
    v: 1,
    now: Date.now(),
    vid,
    sid,
    eng: { pid, active: Math.round(activeMs), scroll: maxScroll, clicks, el, first, vitals: { ...vitals } },
  }
  if (!pvAcked) out.pv = pv
  if (ev.length) out.ev = ev
  return out
}

async function send(final = false) {
  if (!on || !pid) return
  const payload = body()
  dirty = false
  touchSession()
  const json = JSON.stringify(payload)
  const events = (payload.ev as Json[] | undefined) ?? []

  if (final) {
    const ok = navigator.sendBeacon?.(ENDPOINT, new Blob([json], { type: 'text/plain' }))
    if (!ok) fetch(ENDPOINT, { method: 'POST', body: json, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
    return
  }
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', body: json, keepalive: true, headers: { 'Content-Type': 'text/plain' } })
    if (res.ok) pvAcked = true
    else if (res.status === 404 || res.status === 405) {
      // this host has no analytics server (a static preview): stop for this tab
      store(sessionStore(), K.off, '1')
      on = false
    } else if (res.status >= 500) queue.unshift(...events)
  } catch {
    queue.unshift(...events)
  }
}

function flushFinal() {
  settleClicks()
  const now = Date.now()
  if (now - lastFinal < 400 && !queue.length) return
  lastFinal = now
  void send(true)
}

/* ── start ────────────────────────────────────────────────── */

let started = false

export function initAnalytics() {
  if (started || typeof window === 'undefined') return
  started = true

  const params = new URLSearchParams(location.search)
  if (params.get('notrack') === '1') setOptOut(true)
  if (params.get('notrack') === '0') setOptOut(false)

  const devOn = import.meta.env.VITE_ANALYTICS_DEV === '1'
  if (!HOSTS.includes(location.hostname) && !devOn) return
  if (isOptedOut() || store(sessionStore(), K.off) === '1' || navigator.webdriver) return

  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  anon = nav.doNotTrack === '1' || nav.globalPrivacyControl === true
  if (!anon) {
    vid = store(local(), K.vid)
    if (!vid || !/^[\w-]{8,64}$/.test(vid)) {
      vid = rid()
      store(local(), K.vid, vid)
    }
  }
  on = true
  startPage()
  watchVitals()

  const input = () => (lastInput = performance.now())
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, input, { passive: true, capture: true })
  let lastMove = 0
  addEventListener(
    'pointermove',
    () => {
      const now = performance.now()
      if (now - lastMove > 500) {
        lastMove = now
        lastInput = now
      }
    },
    { passive: true },
  )
  let ticking = false
  addEventListener(
    'scroll',
    () => {
      lastInput = performance.now()
      if (!ticking) {
        ticking = true
        requestAnimationFrame(() => {
          ticking = false
          onScroll()
        })
      }
    },
    { passive: true },
  )
  document.addEventListener('click', onClick, { capture: true })
  addEventListener('error', (e) => {
    if (errors++ < MAX_ERRORS) record('js_error', String(e.message || 'Error').slice(0, 200), undefined, { src: (e.filename || '').split('/').pop(), line: e.lineno, col: e.colno })
  })
  addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: string } | undefined
    if (errors++ < MAX_ERRORS) record('js_error', String(r?.message ?? r ?? 'Unhandled rejection').slice(0, 200), undefined, { kind: 'promise' })
  })

  let rescan = 0
  new MutationObserver(() => {
    if (rescan) return
    rescan = window.setTimeout(() => {
      rescan = 0
      scan()
    }, 500)
  }).observe(document.body, { childList: true, subtree: true })

  setInterval(tick, 1000)
  setInterval(() => {
    if (dirty || queue.length) void send()
  }, HEARTBEAT_MS)
  // first beacon soon after load, so short visits still count
  setTimeout(() => void send(), 1500)

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushFinal()
    else lastTick = performance.now()
  })
  addEventListener('pagehide', flushFinal)
  // back/forward cache restores count as a new page view
  addEventListener('pageshow', (e) => {
    if (e.persisted && on) {
      startPage()
      setTimeout(() => void send(), 1000)
    }
  })
}
