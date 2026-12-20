// Small helpers shared by the dashboard: DOM building, formatting, API calls.
import { ICONS } from './icons.js'

/* ── DOM ─────────────────────────────────────────────────── */

const SVG_NS = 'http://www.w3.org/2000/svg'
const SVG_TAGS = new Set(['svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'text', 'defs', 'linearGradient', 'stop', 'title', 'clipPath'])

/**
 * h('div.card', {onclick}, child, 'text', [more]) - builds elements; strings always become text
 * nodes (visitor data never reaches innerHTML). `style` takes an object (set through CSSOM, which
 * the dashboard's CSP allows).
 */
export function h(spec, attrs, ...children) {
  if (attrs === null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) {
    children.unshift(attrs)
    attrs = {}
  }
  const [tag, ...classes] = spec.split('.')
  const svg = SVG_TAGS.has(tag)
  const el = svg ? document.createElementNS(SVG_NS, tag) : document.createElement(tag || 'div')
  if (classes.length) el.setAttribute('class', classes.join(' '))
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue
    if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val)
    else if (k === 'class') el.setAttribute('class', [el.getAttribute('class'), v].filter(Boolean).join(' '))
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'dataset') Object.assign(el.dataset, v)
    else el.setAttribute(k, v === true ? '' : String(v))
  }
  append(el, children)
  return el
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue
    el.append(c instanceof Node ? c : document.createTextNode(String(c)))
  }
  return el
}

export const clear = (el) => {
  el.replaceChildren()
  return el
}

export function icon(name, size = 16) {
  const s = h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' })
  for (const [tag, attrs] of ICONS[name] ?? []) s.append(h(tag, attrs))
  return s
}

/* ── formatting ──────────────────────────────────────────── */

const nf = new Intl.NumberFormat('en-AU')
const nfCompact = new Intl.NumberFormat('en-AU', { notation: 'compact', maximumFractionDigits: 1 })

export const num = (n) => (n === null || n === undefined ? '–' : nf.format(Math.round(n)))
export const compact = (n) => (n === null || n === undefined ? '–' : Math.abs(n) < 10000 ? nf.format(Math.round(n)) : nfCompact.format(n))
export const pct = (x, digits = 0) => (x === null || x === undefined || Number.isNaN(x) ? '–' : `${(x * 100).toFixed(digits)}%`)

/** 4s · 1m 23s · 2h 05m */
export function dur(ms) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '–'
  if (ms > 0 && ms < 950) return '<1s'
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

/** Web-vital values: ms metrics as 0.00 s or 000 ms, CLS unitless */
export function vital(metric, v) {
  if (v === null || v === undefined) return '–'
  if (metric === 'cls') return v.toFixed(2)
  return v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`
}

let TZ = 'Australia/Sydney'
const fmtCache = new Map()
export function setTZ(tz) {
  TZ = tz
  fmtCache.clear()
}
export const getTZ = () => TZ
function fmt(opts) {
  const key = JSON.stringify(opts)
  let f = fmtCache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, ...opts })
    fmtCache.set(key, f)
  }
  return f
}
export const fmtDate = (ts) => fmt({ day: 'numeric', month: 'short' }).format(ts)
export const fmtDateYear = (ts) => fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(ts)
export const fmtTime = (ts) => fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ts)
export const fmtTimeSec = (ts) => fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(ts)
export const fmtMonth = (ts) => fmt({ month: 'short', year: '2-digit' }).format(ts)
export const fmtWeekday = (ts) => fmt({ weekday: 'short' }).format(ts)
export const fmtDateTime = (ts) => `${fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(ts)}, ${fmtTime(ts)}`
/** YYYY-MM-DD in the dashboard's time zone */
export const isoDate = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ts)

export function ago(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 45) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const hr = Math.round(m / 60)
  if (hr < 24) return `${hr} h ago`
  const d = Math.round(hr / 24)
  return d < 30 ? `${d} d ago` : fmtDateYear(ts)
}

/** Bucket label on a time axis */
export function bucketLabel(ts, unit) {
  return unit === 'hour' ? fmtTime(ts) : unit === 'month' ? fmtMonth(ts) : fmtDate(ts)
}

export function rangeLabel(range) {
  if (!range) return ''
  const end = range.to - 1
  if (range.unit === 'hour' && range.to - range.from <= 86400000 + 3600000) return range.preset === '24h' ? 'Last 24 hours' : fmtDateTime(range.from).split(',')[0]
  return `${fmtDate(range.from)} – ${fmtDateYear(end)}`
}

/* ── names for things ────────────────────────────────────── */

export const EVENT_NAMES = {
  download: 'File downloads',
  outbound: 'Links out',
  email_click: 'Email link clicks',
  phone_click: 'Phone link clicks',
  contact_compose: 'Contact form (email drafted)',
  copy_email: 'Email address copied',
  vcard_download: 'Contact card saved',
  nav: 'Links to other pages',
  jump: 'Jumps within a page',
  ui_click: 'Button clicks',
  theme_toggle: 'Theme switched',
  palette_open: 'Quick search opened',
  palette_command: 'Quick search used',
  lightbox_view: 'Figures opened full size',
  project_open: 'Project previews opened',
  project_filter: 'Project filter used',
  skills_search: 'Skills searched',
  code_copy: 'Code copied',
  video_play: 'Video plays',
  video_progress: 'Video watched to',
  js_error: 'JavaScript errors',
}
export const KEY_EVENTS = new Set(['download', 'outbound', 'email_click', 'phone_click', 'contact_compose', 'copy_email', 'vcard_download'])
export const eventName = (n) => EVENT_NAMES[n] ?? n

/** '#projects' → 'Projects section', 'video:x.mp4' → 'Video · x.mp4' */
export function elementName(key) {
  if (!key) return '–'
  if (key.startsWith('#')) {
    const words = key.slice(1).replace(/[-_]+/g, ' ')
    return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
  }
  const i = key.indexOf(':')
  if (i > 0) {
    const kind = key.slice(0, i)
    const rest = key.slice(i + 1)
    const label = { video: 'Video', project: 'Project preview', figure: 'Figure' }[kind] ?? kind
    return `${label} · ${rest}`
  }
  return key
}
export const elementKind = (key) => (key?.startsWith('#') ? 'section' : key?.split(':')[0] ?? '')

export function flag(cc) {
  if (!cc || !/^[A-Z]{2}$/.test(cc)) return ''
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
}

export const MEDIUMS = { direct: 'Direct', search: 'Search', social: 'Social', ai: 'AI assistants', email: 'Email', jobs: 'Job sites', referral: 'Other sites', 'tracked link': 'Tracked links', ref: 'Ref codes', utm: 'Campaigns' }
export const mediumName = (m) => MEDIUMS[m] ?? m ?? '–'

export const shortId = (id) => (id?.startsWith('anon-') ? `anon·${id.slice(5, 9)}` : `#${(id ?? '').slice(0, 6)}`)

/* ── web vitals thresholds (web.dev) ─────────────────────── */

export const VITALS = {
  lcp: { name: 'Largest contentful paint', short: 'LCP', good: 2500, poor: 4000 },
  inp: { name: 'Interaction to next paint', short: 'INP', good: 200, poor: 500 },
  cls: { name: 'Cumulative layout shift', short: 'CLS', good: 0.1, poor: 0.25 },
  fcp: { name: 'First contentful paint', short: 'FCP', good: 1800, poor: 3000 },
  ttfb: { name: 'Time to first byte', short: 'TTFB', good: 800, poor: 1800 },
}
export function vitalStatus(metric, v) {
  const t = VITALS[metric]
  if (v === null || v === undefined || !t) return null
  return v <= t.good ? 'good' : v <= t.poor ? 'warn' : 'poor'
}
export const STATUS = {
  good: { label: 'Good', icon: 'circle-check' },
  warn: { label: 'Needs work', icon: 'circle-alert' },
  poor: { label: 'Poor', icon: 'octagon-x' },
}

/* ── API ─────────────────────────────────────────────────── */

export class AuthError extends Error {}

export async function api(path, params = {}, opts = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()
  const res = await fetch(`/api/admin/${path}${qs ? `?${qs}` : ''}`, {
    method: opts.method ?? 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
  })
  if (res.status === 401) throw new AuthError('Not logged in')
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`)
  return data
}

export const sum = (arr, f = (x) => x) => arr.reduce((a, b) => a + (f(b) ?? 0), 0)
