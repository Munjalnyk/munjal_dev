// The dashboard's views. Each has load() (fetch) and render(data) (build DOM), so the router can
// keep the old view on screen, dimmed, until the new data is in.
import { barList, columns, heatmap, lineChart, vitalTrack, worldMap } from './charts.js'
import {
  KEY_EVENTS, STATUS, VITALS, ago, api, compact, dur, elementKind, elementName, eventName, flag, fmtDateTime, fmtDateYear, fmtTime, fmtTimeSec, h, icon, isoDate, mediumName, num, pct, rangeLabel, shortId, sum, vital, vitalStatus,
} from './lib.js'
import { addFilter, go, href, patch, query, state } from './state.js'

/* ── small building blocks ───────────────────────────────── */

export function card(title, ...content) {
  let opts = {}
  if (content[0] && typeof content[0] === 'object' && !(content[0] instanceof Node) && !Array.isArray(content[0])) opts = content.shift()
  return h(
    `section.card${opts.wide ? '.wide' : ''}${opts.className ? `.${opts.className}` : ''}`,
    title ? h('div.card-head', h('div', h('h3', title), opts.sub ? h('p.card-sub', opts.sub) : null), opts.tools ? h('div.card-tools', opts.tools) : null) : null,
    content,
  )
}

const grid = (...cards) => h('div.grid', cards)

function delta(cur, prev, lowerIsBetter = false) {
  if (!prev && !cur) return null
  if (!prev) return h('span.delta.flat', 'new')
  const d = (cur - prev) / prev
  if (Math.abs(d) < 0.005) return h('span.delta.flat', '±0%')
  const up = d > 0
  const good = lowerIsBetter ? !up : up
  return h(`span.delta.${good ? 'good' : 'bad'}`, icon(up ? 'arrow-up-right' : 'arrow-down-right', 13), `${Math.round(Math.abs(d) * 100)}%`)
}

function tile({ label, value, d, selected, onclick, hint }) {
  const inner = [h('span.tile-label', label), h('span.tile-value', value), h('span.tile-foot', d ?? h('span.delta.flat', ' '), hint ? h('span.tile-hint', hint) : null)]
  return onclick ? h('button.tile', { type: 'button', 'aria-pressed': String(Boolean(selected)), onclick }, inner) : h('div.tile', inner)
}

function facts(rows) {
  return h('dl.facts', rows.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => h('div', h('dt', k), h('dd', v))))
}

const place = (r) => (r.city || r.country ? [flag(r.country), ' ', [r.city, r.country_name ?? r.country].filter(Boolean).join(', ')] : '–')
const tech = (r) => [r.device, r.browser, r.os].filter(Boolean).join(' · ') || '–'
const chip = (text, cls = '') => h(`span.tag${cls ? `.${cls}` : ''}`, text)
const visitorName = (id, label) => label || shortId(id)

/** A table whose rows open a detail view. The first cell holds the real link (for keyboard users). */
function dataTable({ cols, rows, link, empty = 'Nothing here for this range yet.' }) {
  if (!rows.length) return h('p.empty', empty)
  const body = h('tbody')
  for (const r of rows) {
    const to = link?.(r)
    const tr = h('tr', to ? { class: 'clickable', onclick: (e) => !e.target.closest('a,button') && (location.hash = to) } : {})
    cols.forEach((c, i) => {
      const content = c.get(r)
      tr.append(h(c.num ? 'td.num' : 'td', i === 0 && to ? h('a.row-link', { href: to }, content) : content))
    })
    body.append(tr)
  }
  return h('div.scroll-x', h('table.tbl', h('thead', h('tr', cols.map((c) => h(c.num ? 'th.num' : 'th', c.label)))), body))
}

function pager(total, offset, limit) {
  if (total <= limit) return null
  const from = offset + 1
  const to = Math.min(total, offset + limit)
  return h(
    'div.pager',
    h('button.btn', { type: 'button', disabled: offset <= 0, onclick: () => patch({ offset: Math.max(0, offset - limit) || null }) }, icon('chevron-left'), 'Newer'),
    h('span', `${num(from)}–${num(to)} of ${num(total)}`),
    h('button.btn', { type: 'button', disabled: to >= total, onclick: () => patch({ offset: offset + limit }) }, 'Older', icon('chevron-right')),
  )
}

const periodWord = (r) => ({ today: 'yesterday', yesterday: 'the day before', '24h': 'previous 24 h', '7d': 'previous 7 days', '30d': 'previous 30 days', '90d': 'previous 90 days', '12m': 'previous 12 months' })[r.preset] ?? 'previous period'

/* ── Overview ────────────────────────────────────────────── */

const METRICS = {
  visitors: { label: 'Visitors', get: (p) => p.visitors },
  sessions: { label: 'Visits', get: (p) => p.sessions },
  pageviews: { label: 'Page views', get: (p) => p.pageviews },
}

const overview = {
  title: 'Overview',
  scoped: true,
  load: () => api('overview', query()),
  render(d) {
    const k = d.kpis
    const p = d.prev
    const metric = METRICS[state.params.metric] ? state.params.metric : 'visitors'
    const vs = `vs ${periodWord(d.range)}`
    const pick = (m) => () => patch({ metric: m === 'visitors' ? null : m })
    const tiles = h(
      'div.tiles',
      tile({ label: 'Visitors', value: compact(k.visitors), d: delta(k.visitors, p.visitors), hint: vs, selected: metric === 'visitors', onclick: pick('visitors') }),
      tile({ label: 'Visits', value: compact(k.sessions), d: delta(k.sessions, p.sessions), hint: vs, selected: metric === 'sessions', onclick: pick('sessions') }),
      tile({ label: 'Page views', value: compact(k.pageviews), d: delta(k.pageviews, p.pageviews), hint: vs, selected: metric === 'pageviews', onclick: pick('pageviews') }),
      // averages of nothing read as a dash, not as 0s or 0%
      tile({ label: 'Engaged time / visit', value: k.sessions ? dur(k.avgActive) : '–', d: k.sessions ? delta(k.avgActive, p.avgActive) : null }),
      tile({ label: 'Bounce rate', value: k.sessions ? pct(k.bounceRate) : '–', d: k.sessions ? delta(k.bounceRate, p.bounceRate, true) : null }),
      tile({ label: 'Key actions', value: compact(k.keyEvents), d: delta(k.keyEvents, p.keyEvents), hint: 'downloads, emails, links out' }),
      tile({ label: 'Scroll depth', value: k.pageviews ? pct(k.avgScroll / 100) : '–', d: k.pageviews ? delta(k.avgScroll, p.avgScroll) : null }),
    )
    const m = METRICS[metric]
    const chart = lineChart({
      title: `${m.label} over time`,
      sub: rangeLabel(d.range),
      points: d.series.map((x) => ({ t: x.t, v: m.get(x) })),
      prev: d.prevSeries.map((x) => ({ t: x.t, v: m.get(x) })),
      unit: d.range.unit,
      valueLabel: m.label,
      prevLabel: periodWord(d.range).replace(/^./, (c) => c.toUpperCase()),
    })
    if (!k.sessions && !p.sessions) return h('div.stack', tiles, emptyState())
    return h(
      'div.stack',
      tiles,
      h('div.card.wide.chart-card', chart),
      grid(
        card('Top pages', { tools: h('a.more', { href: href('pages') }, 'All pages') }, barList({ rows: d.pages, name: (r) => r.path, value: (r) => r.views, valueLabel: 'Views', sub: (r) => dur(r.avg_active), subLabel: 'Engaged', onClick: (r) => go('page', { path: r.path }) })),
        card('Where visits come from', { tools: h('a.more', { href: href('sources') }, 'Sources') }, barList({ rows: d.sources, name: (r) => r.name ?? 'Direct', value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => pct(r.bounce), subLabel: 'Bounce', onClick: (r) => addFilter('source', r.name) })),
      ),
      h(
        'section.card.wide.map-card',
        h('div.card-head', h('div', h('h3', 'Where visitors are'), h('p.card-sub', 'Approximate city, looked up on this server from the network address')), h('div.card-tools', h('a.more', { href: href('audience') }, 'Audience'))),
        h('div.map-split', worldMap({ cities: d.cities }), barList({ rows: d.countries, name: (r) => [flag(r.name), ' ', r.label ?? r.name ?? 'Unknown'], value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => r.name && addFilter('country', r.name), empty: 'No locations yet.' })),
      ),
      grid(
        card('Networks', { sub: 'The organisation that owns the visitor’s network: a company, university or internet provider', tools: h('a.more', { href: href('audience') }, 'All') }, barList({ rows: d.orgs, name: (r) => r.name, value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => dur(r.avg_active), subLabel: 'Engaged', onClick: (r) => addFilter('org', r.name), empty: 'No network data yet.' })),
        card('Actions', { sub: 'What visitors did, besides reading', tools: h('a.more', { href: href('events') }, 'Events') }, barList({ rows: d.events, name: (r) => [eventName(r.name), KEY_EVENTS.has(r.name) ? chip('key') : null], value: (r) => r.count, valueLabel: 'Count', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => go('events', { name: r.name }), empty: 'No actions recorded yet.' })),
      ),
      grid(
        card('Devices', barList({ rows: d.devices, name: (r) => r.name ?? 'Unknown', value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => pct(r.sessions / Math.max(1, k.sessions)), subLabel: 'Share', onClick: (r) => addFilter('device', r.name) })),
        h('div.card.chart-card', heatmap({ title: 'When people visit', sub: `Visits by weekday and hour (${state.me?.tz ?? ''})`, grid: d.heatmap, label: 'visits' })),
      ),
    )
  },
}

function emptyState() {
  return card(
    'No visits in this range yet',
    { wide: true },
    h('p', 'Visits show up here a few seconds after they happen.'),
    h('ul.plain', h('li', 'Open the site in a private window and click around, then come back.'), h('li', 'This browser is excluded from tracking (see Settings), so your own visits here are not counted.'), h('li', 'Try a longer range, or remove the filters above.')),
  )
}

/* ── Live ────────────────────────────────────────────────── */

const live = {
  title: 'Live',
  scoped: false,
  refresh: 10000,
  load: () => api('live'),
  render(d) {
    const minute = 60000
    const end = Math.floor(d.now / minute)
    const per = new Map(d.perMinute.map((r) => [r.m, r.n]))
    const pts = Array.from({ length: 30 }, (_, i) => ({ t: (end - 29 + i) * minute, v: per.get(end - 29 + i) ?? 0 }))
    const views30 = sum(pts, (p) => p.v)
    return h(
      'div.stack',
      grid(
        card(
          null,
          { className: 'hero-card' },
          h('div.hero', h('span.led.on'), h('span.hero-num', num(d.sessions.length)), h('span.hero-label', d.sessions.length === 1 ? 'person on the site now' : 'people on the site now')),
          h('p.card-sub', `Active in the last 5 minutes · ${num(views30)} page views in the last 30 minutes · updated ${fmtTimeSec(d.now)}`),
        ),
        card('Page views per minute', { sub: 'Last 30 minutes' }, columns({ points: pts, label: 'page views', fmtX: fmtTime })),
      ),
      card(
        'On the site now',
        { wide: true },
        dataTable({
          rows: d.sessions,
          link: (r) => href('session', { id: r.id }, false),
          empty: 'Nobody right now.',
          cols: [
            { label: 'Visitor', get: (r) => [visitorName(r.visitor_id, r.visitor_label), r.is_new ? chip('new') : null] },
            { label: 'Where', get: place },
            { label: 'Network', get: (r) => r.org ?? '–' },
            { label: 'Now on', get: (r) => r.path },
            { label: 'Pages', num: true, get: (r) => num(r.pageviews) },
            { label: 'Engaged', num: true, get: (r) => dur(r.active_ms) },
            { label: 'Came from', get: (r) => r.source ?? 'Direct' },
            { label: 'Device', get: tech },
          ],
        }),
      ),
      card(
        'Last hour',
        { wide: true },
        d.recent.length
          ? h(
              'ol.feed',
              d.recent.map((e) =>
                h(
                  'li',
                  h('time', fmtTimeSec(e.ts)),
                  h('span.feed-what', e.kind === 'view' ? ['Viewed ', h('code', e.path)] : [eventName(e.name), e.label ? [': ', h('span.feed-label', e.label)] : null]),
                  h('a.feed-who', { href: href('session', { id: e.session_id }, false) }, [flag(e.country), ' ', [e.city, e.org].filter(Boolean).join(' · ') || 'Unknown']),
                ),
              ),
            )
          : h('p.empty', 'Nothing in the last hour.'),
      ),
    )
  },
}

/* ── Pages ───────────────────────────────────────────────── */

const pages = {
  title: 'Pages',
  scoped: true,
  load: () => api('pages', query()),
  render(d) {
    const max = Math.max(0, ...d.pages.map((p) => p.views))
    return card(
      'Pages',
      { wide: true, sub: `${rangeLabel(d.range)} · engaged time counts only while the tab is in front and someone is active` },
      dataTable({
        rows: d.pages,
        link: (r) => href('page', { path: r.path }),
        cols: [
          { label: 'Page', get: (r) => h('span.cell-page', h('span', r.path), r.title ? h('small', r.title) : null, h('span.mini', h('span', { style: { width: `${(r.views / Math.max(1, max)) * 100}%` } }))) },
          { label: 'Views', num: true, get: (r) => num(r.views) },
          { label: 'Visitors', num: true, get: (r) => num(r.visitors) },
          { label: 'Engaged / view', num: true, get: (r) => dur(r.avg_active) },
          { label: 'Scroll', num: true, get: (r) => pct(r.avg_scroll / 100) },
          { label: 'Landings', num: true, get: (r) => num(r.entries) },
          { label: 'Exit rate', num: true, get: (r) => pct(r.exitRate) },
        ],
      }),
    )
  },
}

/** Bars, sort order and the number shown always use the same measure: time per view, or total time. */
function attentionList(elements, { showPage = false, limit, by = 'view' } = {}) {
  const value = by === 'total' ? (r) => r.total_ms : (r) => r.total_ms / Math.max(1, r.views)
  return barList({
    rows: [...elements].sort((a, b) => value(b) - value(a)),
    limit,
    name: (r) => [elementName(r.key), elementKind(r.key) !== 'section' ? chip(elementKind(r.key)) : null, showPage ? h('small.sub-path', r.path) : null],
    value,
    fmt: dur,
    valueLabel: by === 'total' ? 'Total on screen' : 'On screen / view',
    sub: (r) => pct(r.reach),
    subLabel: 'Reach',
    onClick: showPage ? (r) => go('page', { path: r.path }) : undefined,
    empty: 'No section timings yet.',
  })
}

/** A small either/or switch, for re-sorting what is already loaded */
function segmented(options, current, onPick) {
  const wrap = h('div.seg', { role: 'group', 'aria-label': 'Measure' })
  for (const [key, text] of options)
    wrap.append(
      h('button.chip', {
        type: 'button',
        'aria-pressed': String(key === current),
        onclick: (e) => {
          for (const b of wrap.children) b.setAttribute('aria-pressed', String(b === e.currentTarget))
          onPick(key)
        },
      }, text),
    )
  return wrap
}

let attentionBy = 'view'
function attentionCard(title, sub, elements, opts = {}) {
  let list = attentionList(elements, { ...opts, by: attentionBy })
  const tools = elements.length
    ? segmented([['view', 'Per view'], ['total', 'Total']], attentionBy, (by) => {
        attentionBy = by
        const next = attentionList(elements, { ...opts, by })
        list.replaceWith(next)
        list = next
      })
    : null
  return card(title, { sub, tools, wide: opts.wide }, list)
}

const page = {
  title: 'Page',
  scoped: true,
  load: () => api('page', query({ path: state.params.path ?? '/' })),
  render(d) {
    const s = d.summary
    const site = state.me?.site ?? ''
    const total = sum(d.scroll, (r) => r.n)
    const reached = (b) => sum(d.scroll.filter((r) => r.b >= b), (r) => r.n) / Math.max(1, total)
    return h(
      'div.stack',
      h('div.page-head', h('a.back', { href: href('pages') }, icon('chevron-left'), 'Pages'), h('h2', d.path), s.title ? h('p.card-sub', s.title) : null, h('a.more', { href: site + d.path, target: '_blank', rel: 'noopener' }, 'Open page', icon('external-link', 13))),
      h('div.tiles', tile({ label: 'Views', value: compact(s.views) }), tile({ label: 'Visitors', value: compact(s.visitors) }), tile({ label: 'Engaged / view', value: dur(s.avg_active) }), tile({ label: 'Scroll depth', value: pct((s.avg_scroll ?? 0) / 100) }), tile({ label: 'Landings', value: compact(s.entries), hint: 'visits that started here' })),
      h('div.card.wide.chart-card', lineChart({ title: 'Views over time', sub: rangeLabel(d.range), points: d.series.map((x) => ({ t: x.t, v: x.pageviews })), prev: null, unit: d.range.unit, valueLabel: 'Views' })),
      grid(
        attentionCard('What people looked at', 'How long each section was on screen, and the share of views that reached it', d.elements),
        card(
          'How far people scrolled',
          { sub: 'Share of views that reached each depth' },
          barList({ rows: [25, 50, 75, 90].map((b) => ({ b, v: reached(b) })), name: (r) => `${r.b}% of the page`, value: (r) => r.v, fmt: (v) => pct(v), max: 1, empty: 'No scroll data yet.' }),
        ),
      ),
      grid(
        card(
          'Came from',
          { sub: 'The page before this one, or where the visit started when it landed here' },
          barList({
            rows: [...d.prev.map((r) => ({ name: r.path, n: r.n, page: true })), ...d.entrySources.map((r) => ({ name: r.name ?? 'Direct', n: r.sessions }))].sort((a, b) => b.n - a.n),
            name: (r) => [r.name, h('small.sub-path', r.page ? 'page on this site' : 'landed here')],
            value: (r) => r.n,
            href: (r) => (r.page ? href('page', { path: r.name }) : r.name !== 'Direct' ? href('page', { path: d.path, source: r.name }) : null),
          }),
        ),
        card('Went to next', barList({ rows: d.next, name: (r) => r.path, value: (r) => r.n, onClick: (r) => go('page', { path: r.path }), empty: 'Nobody went on from here, or this was the last page.' })),
      ),
      card('Actions on this page', { wide: true }, barList({ rows: d.events, name: (r) => [eventName(r.name), r.label ? h('small.sub-path', r.label) : null], value: (r) => r.count, valueLabel: 'Count', sub: (r) => num(r.sessions), subLabel: 'Visits', empty: 'No clicks or other actions recorded here yet.' })),
    )
  },
}

const attention = {
  title: 'Attention',
  scoped: true,
  load: () => api('elements', query()),
  render(d) {
    return attentionCard(
      'What people looked at',
      'Every section and tagged element, across all pages. Time counts only while the tab is in front and the visitor is active; a section counts as seen when half of it, or half the screen, shows it.',
      d.elements,
      { showPage: true, wide: true },
    )
  },
}

/* ── Sources ─────────────────────────────────────────────── */

const sources = {
  title: 'Sources',
  scoped: true,
  load: () => api('sources', query()),
  render(d) {
    return h(
      'div.stack',
      grid(
        card('Channels', barList({ rows: d.mediums, name: (r) => mediumName(r.name), value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => pct(r.bounce), subLabel: 'Bounce', onClick: (r) => addFilter('medium', r.name) })),
        card('Sources', barList({ rows: d.sources, name: (r) => [r.name ?? 'Direct', r.name && mediumName(r.medium) !== r.name ? h('small.sub-path', mediumName(r.medium)) : null], value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.key_events), subLabel: 'Actions', onClick: (r) => addFilter('source', r.name) })),
      ),
      grid(
        card('Referring pages', { sub: 'The exact page a link was clicked on, when the browser shares it' }, barList({ rows: d.referrers, name: (r) => (/^https?:\/\//.test(r.name) ? h('a.ext', { href: r.name, target: '_blank', rel: 'noopener noreferrer' }, r.name.replace(/^https?:\/\/(www\.)?/, '')) : r.name), value: (r) => r.sessions, valueLabel: 'Visits', empty: 'No referrers yet. Most apps and many sites hide them.' })),
        card('Landing pages', barList({ rows: d.entries, name: (r) => r.name, value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => go('page', { path: r.name }) })),
      ),
      card(
        'Campaigns and tracked links',
        { wide: true, sub: 'Visits that arrived with ?ref= or utm_ tags', tools: h('a.more', { href: href('links') }, 'Make a tracked link') },
        dataTable({
          rows: d.campaigns,
          empty: 'None yet. Make a tracked link for your CV or a job application.',
          cols: [
            { label: 'Campaign or link', get: (r) => r.name },
            { label: 'Source', get: (r) => r.source ?? '–' },
            { label: 'Channel', get: (r) => mediumName(r.medium) },
            { label: 'Visits', num: true, get: (r) => num(r.sessions) },
            { label: 'People', num: true, get: (r) => num(r.visitors) },
            { label: 'Last visit', get: (r) => ago(r.last_ts) },
          ],
        }),
      ),
    )
  },
}

/* ── Audience ────────────────────────────────────────────── */

const audience = {
  title: 'Audience',
  scoped: true,
  load: () => api('audience', query()),
  render(d) {
    const nvr = d.newVsReturning
    return h(
      'div.stack',
      h(
        'section.card.wide.map-card',
        h('div.card-head', h('div', h('h3', 'Where visitors are'), h('p.card-sub', 'Approximate city, looked up on this server from the network address. Mobile networks often show a nearby big city. Hover a dot for its numbers.'))),
        d.cities.length ? worldMap({ cities: d.cities }) : h('p.empty', 'No locations yet.'),
      ),
      grid(
        card('Cities', barList({ rows: d.cities, limit: 15, name: (r) => [flag(r.country), ' ', r.name, r.region ? h('small.sub-path', r.region) : null], value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => addFilter('city', r.name), empty: 'No locations yet.' })),
        h(
          'div.stack',
          card('Countries', barList({ rows: d.countries, name: (r) => [flag(r.name), ' ', r.label ?? r.name ?? 'Unknown'], value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => r.name && addFilter('country', r.name) })),
          card('Regions', barList({ rows: d.regions, limit: 10, name: (r) => r.name, value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People' })),
        ),
      ),
      card(
        'Networks',
        { wide: true, sub: 'Who owns the network each visit came from. A company or university name usually means someone there; an internet provider (Telstra, TPG, Optus…) is a home or mobile connection.' },
        dataTable({
          rows: d.orgs,
          empty: 'No network data yet.',
          cols: [
            { label: 'Network', get: (r) => h('button.linkish', { type: 'button', onclick: () => addFilter('org', r.name) }, r.name) },
            { label: 'Cities', get: (r) => (r.cities ?? '').split(',').slice(0, 3).join(', ') || '–' },
            { label: 'Visits', num: true, get: (r) => num(r.sessions) },
            { label: 'People', num: true, get: (r) => num(r.visitors) },
            { label: 'Pages', num: true, get: (r) => num(r.pageviews) },
            { label: 'Engaged', num: true, get: (r) => dur(r.active_ms) },
            { label: 'Last visit', get: (r) => ago(r.last_ts) },
          ],
        }),
      ),
      grid(
        card('New and returning', barList({ rows: nvr, name: (r) => r.name, value: (r) => r.visitors, valueLabel: 'People', sub: (r) => num(r.sessions), subLabel: 'Visits' })),
        card('Languages', { sub: 'The browser’s first language' }, barList({ rows: d.languages, limit: 10, name: (r) => r.name ?? 'Unknown', value: (r) => r.sessions, valueLabel: 'Visits' })),
      ),
      card('Time zones', { wide: true, sub: 'From the visitor’s own clock settings' }, barList({ rows: d.timezones, limit: 12, name: (r) => r.name ?? 'Unknown', value: (r) => r.sessions, valueLabel: 'Visits' })),
    )
  },
}

/* ── Visitors ────────────────────────────────────────────── */

const visitors = {
  title: 'Visitors',
  scoped: true,
  load: () => api('visitors', query({ offset: state.params.offset, limit: 50 })),
  render(d) {
    return card(
      'Visitors',
      { wide: true, sub: 'One row per browser. Label the ones you recognise. “anon” rows sent Do Not Track: they are counted, but their id changes daily and no IP is kept.' },
      dataTable({
        rows: d.visitors,
        link: (r) => href('visitor', { id: r.id }, false),
        cols: [
          { label: 'Visitor', get: (r) => [visitorName(r.id, r.label), r.anon ? chip('anon') : null] },
          { label: 'Where', get: (r) => place(r) },
          { label: 'Network', get: (r) => r.org ?? '–' },
          { label: 'Device', get: (r) => r.tech ?? '–' },
          { label: 'Visits', num: true, get: (r) => (r.all_sessions > r.sessions ? `${num(r.sessions)} (${num(r.all_sessions)} total)` : num(r.sessions)) },
          { label: 'Pages', num: true, get: (r) => num(r.pageviews) },
          { label: 'Engaged', num: true, get: (r) => dur(r.active_ms) },
          { label: 'Actions', num: true, get: (r) => (r.key_events ? num(r.key_events) : '–') },
          { label: 'First came from', get: (r) => r.first_source ?? '–' },
          { label: 'Last seen', get: (r) => ago(r.last_ts) },
        ],
      }),
      pager(d.total, d.offset, d.limit),
    )
  },
}

const visitor = {
  title: 'Visitor',
  scoped: false,
  load: () => api('visitor', { id: state.params.id }),
  render(d) {
    const v = d.visitor
    const label = h('input.input', { value: v.label ?? '', maxlength: 80, placeholder: 'e.g. Recruiter at …', 'aria-label': 'Label' })
    const note = h('textarea.input', { maxlength: 1000, rows: 2, placeholder: 'Notes', 'aria-label': 'Notes' }, v.note ?? '')
    const status = h('span.form-status', { role: 'status' })
    const save = async (e) => {
      e.preventDefault()
      try {
        await api('visitor', {}, { method: 'POST', body: { id: v.id, label: label.value, note: note.value } })
        status.textContent = 'Saved'
      } catch (err) {
        status.textContent = err.message
      }
    }
    const remove = async () => {
      if (!confirm('Delete every visit, page view and action recorded for this visitor? This cannot be undone.')) return
      await api('visitor', { id: v.id }, { method: 'DELETE' })
      go('visitors')
    }
    return h(
      'div.stack',
      h('div.page-head', h('a.back', { href: href('visitors') }, icon('chevron-left'), 'Visitors'), h('h2', visitorName(v.id, v.label)), h('p.card-sub.mono', v.id)),
      grid(
        card('About', facts([
          ['First seen', fmtDateTime(v.first_ts)],
          ['Last seen', `${fmtDateTime(v.last_ts)} (${ago(v.last_ts)})`],
          ['First came from', v.first_source],
          ['First campaign', v.first_campaign],
          ['First page', v.first_path],
          ['Visits', num(d.totals.sessions)],
          ['Page views', num(d.totals.pageviews)],
          ['Engaged time', dur(d.totals.active_ms)],
          ['Key actions', num(d.totals.key_events)],
          ['Tracking', v.anon ? 'Do Not Track: id resets daily, no IP kept' : 'Normal'],
        ])),
        card('Label and notes', h('form.form', { onsubmit: save }, label, note, h('div.form-row', h('button.btn.primary', { type: 'submit' }, icon('check'), 'Save'), status)), h('hr'), h('button.btn.danger', { type: 'button', onclick: remove }, icon('trash-2'), 'Delete this visitor’s data')),
      ),
      card(
        'Visits',
        { wide: true },
        dataTable({
          rows: d.sessions,
          link: (r) => href('session', { id: r.id }, false),
          cols: [
            { label: 'When', get: (r) => fmtDateTime(r.start_ts) },
            { label: 'Length', num: true, get: (r) => dur(r.end_ts - r.start_ts) },
            { label: 'Pages', num: true, get: (r) => num(r.pageviews) },
            { label: 'Engaged', num: true, get: (r) => dur(r.active_ms) },
            { label: 'Actions', num: true, get: (r) => (r.key_events ? num(r.key_events) : '–') },
            { label: 'Came from', get: (r) => r.source ?? 'Direct' },
            { label: 'Where', get: place },
            { label: 'Network', get: (r) => r.org ?? '–' },
            { label: 'Device', get: tech },
          ],
        }),
      ),
      grid(
        card('Pages, by time spent', barList({ rows: d.topPages, name: (r) => r.path, value: (r) => r.active_ms, fmt: dur, valueLabel: 'Engaged', sub: (r) => num(r.views), subLabel: 'Views', onClick: (r) => go('page', { path: r.path }) })),
        card('Key actions', d.keyEvents.length ? h('ol.feed', d.keyEvents.map((e) => h('li', h('time', fmtDateTime(e.ts)), h('span.feed-what', eventName(e.name), e.label ? [': ', h('span.feed-label', e.label)] : null), h('code', e.path)))) : h('p.empty', 'No downloads, emails or links out yet.')),
      ),
    )
  },
}

/* ── Sessions ────────────────────────────────────────────── */

const sessions = {
  title: 'Visits',
  scoped: true,
  load: () => api('sessions', query({ offset: state.params.offset, limit: 50 })),
  render(d) {
    return card(
      'Visits',
      { wide: true, sub: 'Each visit, newest first. Open one to see every page, how long each section was on screen and what was clicked.' },
      dataTable({
        rows: d.sessions,
        link: (r) => href('session', { id: r.id }, false),
        cols: [
          { label: 'When', get: (r) => fmtDateTime(r.start_ts) },
          { label: 'Visitor', get: (r) => [visitorName(r.visitor_id, r.visitor_label), r.is_new ? null : chip('returning')] },
          { label: 'Where', get: place },
          { label: 'Network', get: (r) => r.org ?? '–' },
          { label: 'Came from', get: (r) => r.source ?? 'Direct' },
          { label: 'Path', get: (r) => (r.pageviews > 1 ? `${r.entry_path} → ${r.exit_path}` : r.entry_path) },
          { label: 'Pages', num: true, get: (r) => num(r.pageviews) },
          { label: 'Engaged', num: true, get: (r) => dur(r.active_ms) },
          { label: 'Actions', num: true, get: (r) => (r.key_events ? num(r.key_events) : '–') },
          { label: 'Device', get: tech },
        ],
      }),
      pager(d.total, d.offset, d.limit),
    )
  },
}

const session = {
  title: 'Visit',
  scoped: false,
  load: () => api('session', { id: state.params.id }),
  render(d) {
    const s = d.session
    const t0 = s.start_ts
    const at = (ts) => `+${dur(Math.max(0, ts - t0))}`
    return h(
      'div.stack',
      h(
        'div.page-head',
        h('a.back', { href: href('sessions') }, icon('chevron-left'), 'Visits'),
        h('h2', `Visit on ${fmtDateTime(s.start_ts)}`),
        h('p.card-sub', `${num(s.pageviews)} ${s.pageviews === 1 ? 'page' : 'pages'} · ${dur(s.active_ms)} engaged · ${dur(s.end_ts - s.start_ts)} from first to last activity`),
        h('a.more', { href: href('visitor', { id: s.visitor_id }, false) }, `Visitor ${visitorName(s.visitor_id, s.visitor_label)}`, d.otherSessions > 0 ? ` · ${d.otherSessions} other ${d.otherSessions === 1 ? 'visit' : 'visits'}` : ''),
      ),
      grid(
        card('Who and where', facts([
          ['Place', place(s)],
          ['Region', s.region],
          ['Network', s.org ? `${s.org}${s.asn ? ` (AS${s.asn})` : ''}` : null],
          ['IP address', s.ip ? `${s.ip} (shortened)` : s.anon ? 'not kept (Do Not Track)' : 'not kept'],
          ['Device', tech(s)],
          ['Versions', [s.browser && `${s.browser} ${s.browser_version ?? ''}`, s.os && `${s.os} ${s.os_version ?? ''}`].filter(Boolean).join(' · ')],
          ['Screen', s.screen],
          ['Language', s.lang],
          ['Time zone', s.tz],
          ['Theme', s.theme],
          ['Site', s.host],
        ])),
        card('How they arrived', facts([
          ['Source', s.source ?? 'Direct'],
          ['Channel', mediumName(s.medium)],
          ['Referrer', s.referrer],
          ['Campaign', s.campaign],
          ['Tracked link', s.ref_code],
          ['Search term', s.utm_term],
          ['Landing page', s.entry_path],
          ['Left from', s.exit_path],
          ['New visitor', s.is_new ? 'Yes' : 'No, seen before'],
        ])),
      ),
      card(
        'Timeline',
        { wide: true, sub: 'Each page, in order, with the time each section was on screen and what was clicked' },
        h(
          'ol.timeline',
          d.pages.map((p) =>
            h(
              'li',
              h('div.tl-head', h('time', at(p.ts)), h('a', { href: href('page', { path: p.path }) }, p.path), p.title ? h('small', p.title) : null),
              h('div.tl-stats', h('span', `${dur(p.active_ms)} engaged`), h('span', `scrolled ${pct(p.scroll_pct / 100)}`), h('span', `${num(p.clicks)} clicks`), p.lcp ? h('span', `LCP ${vital('lcp', p.lcp)}`) : null, p.vw ? h('span', `window ${p.vw}×${p.vh}`) : null),
              p.elements.length ? barList({ rows: p.elements.slice(0, 10), name: (e) => elementName(e.key), value: (e) => e.ms, fmt: dur, sub: (e) => (e.first_ms !== null ? `at ${dur(e.first_ms)}` : ''), max: Math.max(...p.elements.map((e) => e.ms)) }) : null,
              p.events.length ? h('ul.tl-events', p.events.map((e) => h('li', h('time', at(e.ts)), h('strong', eventName(e.name)), e.label ? h('span', e.label) : null, e.value !== null ? h('span', `${e.name === 'video_progress' ? `${num(e.value)}%` : num(e.value)}`) : null))) : null,
            ),
          ),
        ),
      ),
    )
  },
}

/* ── Events ──────────────────────────────────────────────── */

const events = {
  title: 'Events',
  scoped: true,
  load: () => api('events', query({ name: state.params.name })),
  render(d) {
    const name = state.params.name
    const list = card(
      'Actions',
      { sub: 'Key actions are marked: file downloads, emails, phone taps, links out and the contact card' },
      barList({ rows: d.events, name: (r) => [eventName(r.name), KEY_EVENTS.has(r.name) ? chip('key') : null, h('small.sub-path', r.name)], value: (r) => r.count, valueLabel: 'Count', sub: (r) => num(r.visitors), subLabel: 'People', onClick: (r) => patch({ name: r.name }) }),
    )
    if (!name) return h('div.stack', list)
    return h(
      'div.stack',
      grid(
        list,
        card(
          eventName(name),
          { sub: 'Breakdown by label (file, link, button or search term)', tools: h('button.chip', { type: 'button', onclick: () => patch({ name: null }) }, icon('x', 13), 'Close') },
          barList({ rows: d.labels, name: (r) => r.label ?? '(no label)', value: (r) => r.count, valueLabel: 'Count', sub: (r) => ago(r.last_ts), subLabel: 'Last', subWide: true }),
        ),
      ),
    )
  },
}

/* ── Tech ────────────────────────────────────────────────── */

const techView = {
  title: 'Tech',
  scoped: true,
  load: () => api('tech', query()),
  render(d) {
    const list = (rows, key) => barList({ rows, name: (r) => r.name ?? 'Unknown', value: (r) => r.sessions, valueLabel: 'Visits', sub: (r) => num(r.visitors), subLabel: 'People', onClick: key ? (r) => r.name && addFilter(key, r.name) : undefined })
    return h(
      'div.stack',
      grid(card('Devices', list(d.devices, 'device')), card('Browsers', list(d.browserFamilies, 'browser'))),
      grid(card('Operating systems', list(d.os, null)), card('Browser versions', list(d.browsers, null))),
      grid(card('Screen sizes', list(d.screens, null)), card('Light or dark theme', { sub: 'The theme the site was showing when the visit started' }, list(d.themes.map((r) => ({ ...r, name: r.name ? r.name[0].toUpperCase() + r.name.slice(1) : null })), null))),
    )
  },
}

/* ── Performance ─────────────────────────────────────────── */

function statusTag(metric, v) {
  const st = vitalStatus(metric, v)
  if (!st) return h('span.muted', '–')
  return h(`span.status.st-${st}`, icon(STATUS[st].icon, 13), vital(metric, v))
}

const performance_ = {
  title: 'Performance',
  scoped: true,
  load: () => api('vitals', query()),
  render(d) {
    const metrics = ['lcp', 'inp', 'cls', 'fcp', 'ttfb']
    const o = d.overall
    const vtile = (m) => {
      const v = o[m].p75
      const st = vitalStatus(m, v)
      return h(
        'div.tile.vtile',
        h('span.tile-label', `${VITALS[m].short} · ${VITALS[m].name}`),
        h('span.tile-value', vital(m, v)),
        vitalTrack(m, v),
        h('span.tile-foot', st ? h(`span.status.st-${st}`, icon(STATUS[st].icon, 13), STATUS[st].label) : h('span.muted', 'No data yet'), h('span.tile-hint', `p75 of ${num(o[m].n)} · good ≤ ${vital(m, VITALS[m].good)}`)),
      )
    }
    const cols = (first) => [first, { label: 'Views', num: true, get: (r) => num(r.n) }, ...metrics.map((m) => ({ label: VITALS[m].short, num: true, get: (r) => statusTag(m, r[m].p75) }))]
    return h(
      'div.stack',
      h('p.lede', 'Real loading speed and responsiveness from visitors’ browsers. Each figure is the 75th percentile: three in four views were this fast or faster. Thresholds are Google’s Core Web Vitals.'),
      h('div.tiles', metrics.map(vtile)),
      card('By page', { wide: true }, dataTable({ rows: d.pages, link: (r) => href('page', { path: r.path }), cols: cols({ label: 'Page', get: (r) => r.path }) })),
      card('By device', { wide: true }, dataTable({ rows: d.devices, cols: cols({ label: 'Device', get: (r) => r.device ?? 'Unknown' }) })),
      card(
        'JavaScript errors',
        { wide: true, sub: 'Up to five per page view are reported' },
        dataTable({
          rows: d.errors,
          empty: 'No errors reported. Good.',
          cols: [
            { label: 'Message', get: (r) => h('code', r.message ?? '(no message)') },
            { label: 'Where', get: (r) => { try { const p = JSON.parse(r.props ?? '{}'); return p.src ? `${p.src}:${p.line ?? ''}` : p.kind ?? '–' } catch { return '–' } } },
            { label: 'Pages', get: (r) => (r.paths ?? '').split(',').slice(0, 3).join(', ') },
            { label: 'Count', num: true, get: (r) => num(r.count) },
            { label: 'Visits', num: true, get: (r) => num(r.sessions) },
            { label: 'Last', get: (r) => ago(r.last_ts) },
          ],
        }),
      ),
    )
  },
}

/* ── Tracked links ───────────────────────────────────────── */

const PAGES = ['/', '/projects/solar-flow', '/projects/led-power-box', '/projects/cochlear-model']

const links = {
  title: 'Tracked links',
  scoped: false,
  load: () => api('links'),
  render(d) {
    const urlFor = (l) => `${d.site}${l.target === '/' ? '/' : l.target}?ref=${encodeURIComponent(l.code)}`
    const copy = async (text, btn) => {
      try {
        await navigator.clipboard.writeText(text)
        btn.replaceChildren(icon('check', 14), 'Copied')
      } catch {
        prompt('Copy this link:', text)
      }
    }
    const nameIn = h('input.input', { name: 'label', required: true, maxlength: 80, placeholder: 'e.g. CV PDF, LinkedIn, Atlassian application' })
    const targetIn = h('input.input', { name: 'target', value: '/', list: 'known-pages', maxlength: 200 })
    const noteIn = h('input.input', { name: 'note', maxlength: 300, placeholder: 'Optional note' })
    const status = h('span.form-status', { role: 'status' })
    const create = async (e) => {
      e.preventDefault()
      try {
        const r = await api('links', {}, { method: 'POST', body: { label: nameIn.value, target: targetIn.value, note: noteIn.value } })
        status.textContent = `Made ${r.code}`
        dispatchEvent(new Event('mn:refresh'))
      } catch (err) {
        status.textContent = err.message
      }
    }
    return h(
      'div.stack',
      card(
        'Make a tracked link',
        { wide: true, sub: 'Use a different link on each CV, profile or job application. Visits that arrive through one are credited to it, so you can see which was opened, when, and from where.' },
        h(
          'form.form.form-inline',
          { onsubmit: create },
          h('label', h('span', 'Name'), nameIn),
          h('label', h('span', 'Page'), targetIn, h('datalist', { id: 'known-pages' }, PAGES.map((p) => h('option', { value: p })))),
          h('label', h('span', 'Note'), noteIn),
          h('button.btn.primary', { type: 'submit' }, icon('link'), 'Make link'),
          status,
        ),
      ),
      card(
        'Your links',
        { wide: true },
        dataTable({
          rows: d.links,
          empty: 'No tracked links yet.',
          cols: [
            { label: 'Name', get: (r) => [r.label, r.note ? h('small.sub-path', r.note) : null] },
            {
              label: 'Link',
              get: (r) => {
                const shown = urlFor(r).replace(/^https?:\/\//, '')
                const q = shown.indexOf('?')
                // a long link breaks before its ?ref= part, not mid-word
                return h('span.link-cell', h('code', shown.slice(0, q), h('wbr'), shown.slice(q)), h('button.chip', { type: 'button', onclick: (e) => copy(urlFor(r), e.currentTarget) }, icon('copy', 13), 'Copy'))
              },
            },
            { label: 'Visits', num: true, get: (r) => num(r.sessions) },
            { label: 'People', num: true, get: (r) => num(r.visitors) },
            { label: 'Last 30 days', num: true, get: (r) => num(r.sessions_30d) },
            { label: 'Last visit', get: (r) => (r.last_ts ? h('a', { href: href('sessions', { ref: r.code, range: 'all' }, false) }, ago(r.last_ts)) : 'never') },
            { label: '', get: (r) => h('button.icon-btn', { type: 'button', title: 'Delete link', 'aria-label': `Delete ${r.label}`, onclick: async () => { if (confirm(`Delete the link “${r.label}”? Past visits keep their ref code.`)) { await api('links', { code: r.code }, { method: 'DELETE' }); dispatchEvent(new Event('mn:refresh')) } } }, icon('trash-2', 15)) },
          ],
        }),
      ),
    )
  },
}

/* ── Settings ────────────────────────────────────────────── */

export const NOTRACK = 'mn_notrack'
export const KEEP_TRACKING = 'mn_admin_keep_tracking'
const ls = {
  get: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k, v) => {
    try {
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
    } catch {
      /* storage blocked */
    }
  },
}
export { ls }

const settings = {
  title: 'Settings',
  scoped: false,
  load: async () => state.me,
  render(me) {
    const excluded = ls.get(NOTRACK) === '1'
    const toggle = h('input', { type: 'checkbox', checked: excluded, onchange: (e) => {
      const on = e.currentTarget.checked
      ls.set(NOTRACK, on ? '1' : null)
      ls.set(KEEP_TRACKING, on ? null : '1')
      state_.textContent = on ? 'This browser is not counted.' : 'This browser is counted like any visitor.'
    } })
    const state_ = h('span.form-status', { role: 'status' }, excluded ? 'This browser is not counted.' : 'This browser is counted like any visitor.')
    const geo = (g, label) => (g ? `${label}: built ${fmtDateYear(g.built)}` : `${label}: not installed`)
    const ex = (type) => h('a.btn', { href: `/api/admin/export?${new URLSearchParams({ ...query(), type })}`, download: '' }, icon('download', 14), type === 'pageviews' ? 'Page views' : type === 'elements' ? 'Section timings' : type[0].toUpperCase() + type.slice(1))
    return h(
      'div.stack',
      grid(
        card('Your own visits', h('label.switch', toggle, h('span', 'Don’t count visits from this browser')), state_, h('p.card-sub', 'Signing in here turns this on for munjal.dev. For test.munjal.dev or another browser or phone, open the site once with ?notrack=1 at the end of the address.')),
        card('Export', { sub: `CSV files for the selected range (${rangeLabel(state.lastRange) || 'last 7 days'}), times in ${me.tz}` }, h('div.btn-row', ['pageviews', 'sessions', 'events', 'elements'].map(ex))),
      ),
      grid(
        card('Privacy settings on the server', facts([
          ['IP addresses', me.ipMode === 'full' ? 'kept in full' : me.ipMode === 'none' ? 'not kept' : 'shortened before saving (last part removed)'],
          ['Stored IPs deleted after', `${num(me.ipRetentionDays)} days`],
          ['Visit data deleted after', me.dataRetentionDays > 0 ? `${num(me.dataRetentionDays)} days` : 'never (kept until you delete it)'],
          ['Do Not Track / GPC', 'counted without an id or IP'],
          ['Cookies', 'none on the site; one login cookie here'],
          ['Time zone', me.tz],
          ['Server version', me.version],
        ])),
        card('Location data', facts([['City database', geo(me.geoMeta?.city, 'DB-IP City Lite')], ['Network database', geo(me.geoMeta?.asn, 'DB-IP ASN Lite')]]), h('p.card-sub', 'Lookups happen on this server; addresses are never sent anywhere. ', h('a', { href: 'https://db-ip.com', target: '_blank', rel: 'noopener' }, 'IP geolocation by DB-IP'), ' (CC BY 4.0).')),
      ),
    )
  },
}

export const VIEWS = { overview, live, pages, page, attention, sources, audience, visitors, visitor, sessions, session, events, tech: techView, performance: performance_, links, settings }

export const NAV = [
  ['overview', 'Overview', 'layout-dashboard'],
  ['live', 'Live', 'radio'],
  null,
  ['pages', 'Pages', 'file-text'],
  ['attention', 'Attention', 'eye'],
  ['events', 'Events', 'mouse-pointer-click'],
  null,
  ['sources', 'Sources', 'signpost'],
  ['links', 'Tracked links', 'link'],
  null,
  ['audience', 'Audience', 'globe'],
  ['visitors', 'Visitors', 'users'],
  ['sessions', 'Visits', 'route'],
  null,
  ['tech', 'Tech', 'monitor-smartphone'],
  ['performance', 'Performance', 'gauge'],
  ['settings', 'Settings', 'settings'],
]
/** detail views light up their parent in the nav */
export const PARENT = { page: 'pages', visitor: 'visitors', session: 'sessions' }
export { isoDate }
