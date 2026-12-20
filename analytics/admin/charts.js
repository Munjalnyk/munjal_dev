// Hand-drawn SVG charts for the dashboard. One shared tooltip; every chart also has a table
// (or is a list that shows its own numbers), so nothing is only readable on hover.
import { LAND } from './world.js'
import { append, bucketLabel, clear, flag, h, num, vitalStatus, VITALS } from './lib.js'

/** "1 visit", "2 visits": labels are written in the plural */
const units = (n, label) => (n === 1 ? label.replace(/s$/, '') : label)

let uid = 0
const nextId = (p) => `${p}${++uid}`

/* ── lifecycle: views are rebuilt on every navigation ────── */

const observers = new Set()
export function disposeCharts() {
  for (const o of observers) o.disconnect()
  observers.clear()
  hideTip()
}
function onResize(el, cb) {
  let last = 0
  let raf = 0
  const ro = new ResizeObserver((entries) => {
    const w = Math.round(entries[0].contentRect.width)
    if (!w || w === last) return
    last = w
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => cb(w))
  })
  ro.observe(el)
  observers.add(ro)
}

/* ── tooltip ─────────────────────────────────────────────── */

const tip = h('div.tip', { role: 'tooltip', 'aria-hidden': 'true' })
document.body.append(tip)

/** rows: [{value, label, key: 'line'|'dot'|'dim'}] — the value leads, the name follows */
export function tipContent(title, rows) {
  return [
    title ? h('div.tip-title', title) : null,
    ...rows.map((r) => h('div.tip-row', r.key ? h(`span.key.key-${r.key}`) : null, h('strong', r.value), r.label ? h('span', r.label) : null)),
  ]
}
export function showTip(content, x, y) {
  clear(tip)
  append(tip, content)
  tip.classList.add('on')
  const pad = 12
  const r = tip.getBoundingClientRect()
  let left = x + 14
  let top = y + 14
  if (left + r.width > innerWidth - pad) left = x - r.width - 14
  if (top + r.height > innerHeight - pad) top = y - r.height - 14
  tip.style.left = `${Math.max(pad, left)}px`
  tip.style.top = `${Math.max(pad, top)}px`
}
export function hideTip() {
  tip.classList.remove('on')
}
/** tooltip for a focusable mark: pointer and keyboard show the same thing */
function hover(el, content) {
  el.addEventListener('pointermove', (e) => showTip(content(), e.clientX, e.clientY))
  el.addEventListener('pointerleave', hideTip)
  el.addEventListener('focus', () => {
    const r = el.getBoundingClientRect()
    showTip(content(), r.right, r.top)
  })
  el.addEventListener('blur', hideTip)
}

/* ── shared bits ─────────────────────────────────────────── */

function niceTicks(max, count = 4) {
  if (max <= 0) return [0, 1]
  const raw = max / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw))
  const top = Math.ceil(max / step) * step
  const out = []
  for (let t = 0; t <= top + 1e-9; t += step) out.push(t)
  return out
}

/** rounded at the data end, square at the baseline */
function colPath(x, y, w, hgt, r = 4) {
  r = Math.min(r, w / 2, hgt)
  return `M${x},${y + hgt}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + hgt}Z`
}

/** Card frame with a title, optional legend and a chart/table switch */
export function chartFrame({ title, sub, legend, table }) {
  const body = h('div.chart-body')
  const tableWrap = table ? h('div.chart-table.scroll-x', { hidden: true }) : null
  let showing = false
  const toggle = table
    ? h(
        'button.chip',
        {
          type: 'button',
          'aria-pressed': 'false',
          onclick: (e) => {
            showing = !showing
            e.currentTarget.setAttribute('aria-pressed', String(showing))
            e.currentTarget.textContent = showing ? 'Chart' : 'Table'
            body.hidden = showing
            tableWrap.hidden = !showing
            if (showing && !tableWrap.firstChild) tableWrap.append(table())
          },
        },
        'Table',
      )
    : null
  const head = h('div.card-head', h('div', h('h3', title), sub ? h('p.card-sub', sub) : null), h('div.card-tools', legend, toggle))
  return { el: h('figure.chart', head, body, tableWrap), body }
}

export function legendItems(items) {
  return h('ul.legend', items.map((i) => h('li', h(`span.key.key-${i.key}`), i.label)))
}

export function table(cols, rows) {
  return h(
    'table.tbl',
    h('thead', h('tr', cols.map((c) => h(c.num ? 'th.num' : 'th', c.label)))),
    h('tbody', rows.map((r) => h('tr', cols.map((c) => h(c.num ? 'td.num' : 'td', c.get(r)))))),
  )
}

/* ── line chart: one measure over time, this period vs the previous one ── */

/**
 * points: [{t, v}], prev: [{t, v}] | null. One y-axis (both are the same measure).
 */
export function lineChart({ title, sub, points, prev, unit, valueLabel, prevLabel, fmt = num, height = 240 }) {
  const hasPrev = prev && prev.some((p) => p.v > 0)
  const legend = hasPrev ? legendItems([{ key: 'line', label: valueLabel }, { key: 'dim', label: prevLabel }]) : null
  const frame = chartFrame({
    title,
    sub,
    legend,
    table: () =>
      table(
        [
          { label: unit === 'hour' ? 'Hour' : unit === 'month' ? 'Month' : 'Day', get: (r) => bucketLabel(r.t, unit) },
          { label: valueLabel, num: true, get: (r) => fmt(r.v) },
          ...(hasPrev ? [{ label: prevLabel, num: true, get: (r) => (r.p ? `${fmt(r.p.v)} (${bucketLabel(r.p.t, unit)})` : '–') }] : []),
        ],
        points.map((p, i) => ({ ...p, p: prev?.[i] })),
      ),
  })
  const plot = h('div.plot', { tabindex: 0, role: 'img', 'aria-label': `${title}: line chart. Use the arrow keys to read values, or switch to the table.` })
  frame.body.append(plot)
  let active = -1

  onResize(plot, (W) => {
    clear(plot)
    const m = { l: 40, r: 14, t: 14, b: 30 }
    const pw = Math.max(10, W - m.l - m.r)
    const ph = height - m.t - m.b
    const n = points.length
    const max = Math.max(...points.map((p) => p.v), ...(hasPrev ? prev.map((p) => p.v) : [0]))
    const ticks = niceTicks(max)
    const top = ticks[ticks.length - 1]
    const x = (i) => m.l + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw)
    const y = (v) => m.t + ph - (v / top) * ph
    const gid = nextId('g')

    const svg = h('svg', { width: W, height, viewBox: `0 0 ${W} ${height}`, class: 'line-chart' })
    svg.append(h('defs', h('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop.s1-stop', { offset: '0', 'stop-opacity': '0.2' }), h('stop.s1-stop', { offset: '1', 'stop-opacity': '0.02' }))))
    for (const t of ticks) {
      svg.append(h(t === 0 ? 'line.ax' : 'line.gl', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }))
      svg.append(h('text.tick', { x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end' }, fmt(t)))
    }
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 64))))
    points.forEach((p, i) => {
      if (i % every === 0 || (n < 10 && i === n - 1)) svg.append(h('text.tick', { x: x(i), y: height - 8, 'text-anchor': n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, bucketLabel(p.t, unit)))
    })
    const line = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('')
    if (hasPrev) svg.append(h('path.dim-line', { d: line(prev.slice(0, n)) }))
    if (n > 1) svg.append(h('path', { d: `${line(points)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`, fill: `url(#${gid})` }))
    svg.append(h('path.s1-line', { d: n > 1 ? line(points) : `M${x(0) - 4},${y(points[0]?.v ?? 0)}h8` }))
    if (n) svg.append(h('circle.s1-dot', { cx: x(n - 1), cy: y(points[n - 1].v), r: 4 }))

    const cross = h('line.cross', { y1: m.t, y2: m.t + ph, visibility: 'hidden' })
    const dot = h('circle.s1-dot', { r: 4.5, visibility: 'hidden' })
    const pdot = h('circle.dim-dot', { r: 3.5, visibility: 'hidden' })
    svg.append(cross, pdot, dot)
    const hit = h('rect', { x: m.l - 10, y: 0, width: pw + 20, height, fill: 'transparent' })
    svg.append(hit)
    plot.append(svg)

    const show = (i, cx, cy) => {
      active = Math.max(0, Math.min(n - 1, i))
      const p = points[active]
      const q = hasPrev ? prev[active] : null
      for (const el of [cross, dot]) el.setAttribute('visibility', 'visible')
      cross.setAttribute('x1', x(active))
      cross.setAttribute('x2', x(active))
      dot.setAttribute('cx', x(active))
      dot.setAttribute('cy', y(p.v))
      if (q) {
        pdot.setAttribute('visibility', 'visible')
        pdot.setAttribute('cx', x(active))
        pdot.setAttribute('cy', y(q.v))
      }
      const rows = [{ key: 'line', value: fmt(p.v), label: valueLabel }]
      if (q) rows.push({ key: 'dim', value: fmt(q.v), label: `${bucketLabel(q.t, unit)} (previous)` })
      const r = plot.getBoundingClientRect()
      showTip(tipContent(bucketLabel(p.t, unit), rows), cx ?? r.left + x(active), cy ?? r.top + y(p.v))
    }
    const hide = () => {
      for (const el of [cross, dot, pdot]) el.setAttribute('visibility', 'hidden')
      hideTip()
    }
    hit.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect()
      const px = e.clientX - r.left
      show(n <= 1 ? 0 : Math.round(((px - m.l) / pw) * (n - 1)), e.clientX, e.clientY)
    })
    hit.addEventListener('pointerleave', hide)
    plot.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(e.key)) return
      e.preventDefault()
      if (e.key === 'Escape') return hide()
      const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (active < 0 ? n - 1 : active) + (e.key === 'ArrowLeft' ? -1 : 1)
      show(i)
    }
    plot.onblur = hide
  })
  return frame.el
}

/* ── columns: short runs like page views per minute ───────── */

export function columns({ points, label, fmtX, height = 132 }) {
  const wrap = h('div.plot')
  onResize(wrap, (W) => {
    clear(wrap)
    const m = { l: 28, r: 6, t: 10, b: 22 }
    const pw = W - m.l - m.r
    const ph = height - m.t - m.b
    const n = points.length
    const ticks = niceTicks(Math.max(...points.map((p) => p.v)), 2)
    const top = ticks[ticks.length - 1]
    const slot = pw / n
    const bw = Math.min(24, Math.max(2, slot - 2))
    const svg = h('svg', { width: W, height, viewBox: `0 0 ${W} ${height}` })
    for (const t of ticks) {
      const yy = m.t + ph - (t / top) * ph
      svg.append(h(t === 0 ? 'line.ax' : 'line.gl', { x1: m.l, x2: W - m.r, y1: yy, y2: yy }), h('text.tick', { x: m.l - 6, y: yy + 4, 'text-anchor': 'end' }, num(t)))
    }
    points.forEach((p, i) => {
      const x0 = m.l + i * slot + (slot - bw) / 2
      const bh = (p.v / top) * ph
      if (bh > 0) svg.append(h('path.s1-fill', { d: colPath(x0, m.t + ph - bh, bw, bh) }))
      const hitEl = h('rect.hit', { x: m.l + i * slot, y: m.t, width: slot, height: ph, tabindex: 0, 'aria-label': `${fmtX(p.t)}: ${p.v} ${units(p.v, label)}` })
      hover(hitEl, () => tipContent(fmtX(p.t), [{ value: num(p.v), label }]))
      svg.append(hitEl)
      if (i === 0 || i === n - 1 || i === Math.floor(n / 2)) svg.append(h('text.tick', { x: x0 + bw / 2, y: height - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, fmtX(p.t)))
    })
    wrap.append(svg)
  })
  return wrap
}

/* ── ranked bars as a list (the list shows its own numbers) ─ */

/**
 * rows: data; name(r) → string|Node; value(r) → number; fmt(value); sub(r) → string (second column)
 * onClick(r) or href(r) makes rows actionable.
 */
export function barList({ rows, name, value, fmt = num, sub, subLabel, subWide, valueLabel, onClick, href, empty = 'Nothing in this range yet.', limit, max: maxIn }) {
  if (!rows.length) return h('p.empty', empty)
  const shown = limit ? rows.slice(0, limit) : rows
  const max = maxIn ?? Math.max(...shown.map(value), 0)
  const list = h(subWide ? 'ol.bars.sub-wide' : 'ol.bars')
  if (valueLabel || subLabel) list.append(h('li.bars-head', { 'aria-hidden': 'true' }, h('span'), h('span', valueLabel ?? ''), h('span', subLabel ?? '')))
  for (const r of shown) {
    const v = value(r)
    const inner = [
      h('span.bars-name', name(r)),
      h('span.bars-val', fmt(v)),
      h('span.bars-sub', sub ? sub(r) : ''),
      h('span.bars-track', h('span.bars-fill', { style: { width: `${max > 0 ? Math.max(0.5, (v / max) * 100) : 0}%` } })),
    ]
    const link = href?.(r)
    const el = link ? h('a.bars-row', { href: link }, inner) : onClick ? h('button.bars-row', { type: 'button', onclick: () => onClick(r) }, inner) : h('div.bars-row', inner)
    list.append(h('li', el))
  }
  return list
}

/* ── heatmap: weekday × hour, one hue, more is stronger ───── */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function heatmap({ title, sub, grid, label = 'sessions' }) {
  const max = Math.max(0, ...grid.flat())
  const level = (v) => (v <= 0 || max <= 0 ? 0 : Math.min(5, 1 + Math.floor((v / max) * 4.999)))
  const scale = h('div.scale', h('span', 'Less'), [1, 2, 3, 4, 5].map((q) => h(`span.sw.q${q}`)), h('span', 'More'), h('span.scale-max', max ? `busiest hour: ${num(max)} ${units(max, label)}` : ''))
  const frame = chartFrame({
    title,
    sub,
    table: () =>
      table(
        [{ label: 'Day', get: (r) => r.d }, ...Array.from({ length: 24 }, (_, hr) => ({ label: String(hr).padStart(2, '0'), num: true, get: (r) => (r.v[hr] ? num(r.v[hr]) : '·') }))],
        grid.map((v, i) => ({ d: DAYS[i], v })),
      ),
  })
  const plot = h('div.plot')
  frame.body.append(plot, scale)
  onResize(plot, (W) => {
    clear(plot)
    const lw = 34
    const gap = 2
    const cw = (W - lw) / 24
    const ch = Math.min(22, Math.max(10, cw))
    const H = 7 * ch + 18
    const svg = h('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` })
    grid.forEach((row, d) => {
      svg.append(h('text.tick', { x: 0, y: d * ch + ch / 2 + 4 }, DAYS[d]))
      row.forEach((v, hr) => {
        const cell = h(`rect.cell.q${level(v)}`, { x: lw + hr * cw + gap / 2, y: d * ch + gap / 2, width: Math.max(1, cw - gap), height: ch - gap, rx: 2, tabindex: v ? 0 : -1, 'aria-label': `${DAYS[d]} ${hr}:00: ${v} ${label}` })
        hover(cell, () => tipContent(`${DAYS[d]} · ${String(hr).padStart(2, '0')}:00–${String((hr + 1) % 24).padStart(2, '0')}:00`, [{ value: num(v), label }]))
        svg.append(cell)
      })
    })
    for (const hr of cw > 22 ? [0, 3, 6, 9, 12, 15, 18, 21] : [0, 6, 12, 18]) svg.append(h('text.tick', { x: lw + hr * cw + 1, y: H - 2 }, String(hr).padStart(2, '0')))
    plot.append(svg)
  })
  return frame.el
}

/* ── dot-matrix world map with visitor cities ─────────────── */

let landPath = null
function landDots(cell) {
  if (landPath) return landPath
  const bits = Uint8Array.from(atob(LAND.data), (c) => c.charCodeAt(0))
  const r = cell * 0.26
  let d = ''
  for (let row = 0; row < LAND.rows; row++)
    for (let col = 0; col < LAND.cols; col++) {
      const i = row * LAND.cols + col
      if (bits[i >> 3] & (1 << (i & 7))) {
        const cx = col * cell + cell / 2
        const cy = row * cell + cell / 2
        d += `M${cx - r},${cy}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`
      }
    }
  landPath = d
  return d
}

export function worldMap({ cities, label = 'sessions' }) {
  const cell = 10
  const W = LAND.cols * cell
  const H = LAND.rows * cell
  const proj = (lon, lat) => [((lon + 180) / 360) * W, ((LAND.latTop - lat) / (LAND.rows * LAND.step)) * H]
  const svg = h('svg.map', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Map of visitor cities (${cities.length}); the list beside it has the numbers` })
  svg.append(h('path.land', { d: landDots(cell) }))
  const placed = cities.filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon)).sort((a, b) => b.sessions - a.sessions)
  const max = Math.max(1, ...placed.map((c) => c.sessions))
  const dots = placed.map((c) => {
    const [x, y] = proj(c.lon, c.lat)
    return { c, x, y, r: 7 + 15 * Math.sqrt(c.sessions / max) }
  })
  for (const { c, x, y, r } of dots) {
    const g = h('g.city', { tabindex: 0, 'aria-label': `${c.name}, ${c.country}: ${c.sessions} ${label}` })
    g.append(h('circle.city-halo', { cx: x, cy: y, r: r * 2.1 }), h('circle.city-dot', { cx: x, cy: y, r }), h('circle', { cx: x, cy: y, r: Math.max(r, 26), fill: 'transparent' }))
    hover(g, () => tipContent(`${flag(c.country)} ${c.name}${c.region ? `, ${c.region}` : ''}`, [{ value: num(c.sessions), label }, { value: num(c.visitors), label: 'visitors' }]))
    svg.append(g)
  }
  // Names are laid out again whenever the map changes size, so they stay 11.5px on screen
  const wrap = h('div.map-wrap', svg)
  let layer = null
  onResize(wrap, (w) => {
    const next = mapLabels(dots, W, H, w / W)
    if (layer) layer.replaceWith(next)
    else svg.append(next)
    layer = next
  })
  return wrap
}

/** Names for the biggest cities, on a layer above every dot. A name is only drawn where it
 *  clears the map edge, the other dots and the names already placed; crowded ones rely on hover. */
function mapLabels(dots, W, H, scale) {
  const FS = 11.5 / scale
  const layer = h('g.map-labels', { 'aria-hidden': 'true', style: { 'font-size': `${FS}px`, 'stroke-width': `${3.5 / scale}px` } })
  const CH = FS * 0.72 // Martian Mono is a wide face
  const pad = 6 / scale
  const boxes = []
  const hitsDot = (b, self) =>
    dots.some((d) => {
      if (d === self) return false
      const nx = Math.max(b[0], Math.min(d.x, b[2]))
      const ny = Math.max(b[1], Math.min(d.y, b[3]))
      return Math.hypot(nx - d.x, ny - d.y) < d.r + pad
    })
  const hitsBox = (b) => boxes.some((o) => b[0] < o[2] + pad && b[2] > o[0] - pad && b[1] < o[3] + pad && b[3] > o[1] - pad)
  const named = []
  for (const d of dots.slice(0, 12)) {
    if (named.length >= 5) break
    // one name per cluster, so a busy region doesn't use up every label
    if (named.some((o) => Math.hypot(o.x - d.x, o.y - d.y) < 70 / scale)) continue
    const text = d.c.name.replace(/\s*\(.*\)$/, '')
    const w = text.length * CH
    const gap = 5 / scale
    const spots = [
      [d.x + d.r + gap, d.y + FS * 0.36, 'start'],
      [d.x - d.r - gap, d.y + FS * 0.36, 'end'],
      [d.x, d.y - d.r - gap, 'middle'],
      [d.x, d.y + d.r + gap + FS * 0.8, 'middle'],
    ]
    for (const [x, y, anchor] of spots) {
      const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2
      const b = [x0, y - FS * 0.8, x0 + w, y + FS * 0.2]
      if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || hitsBox(b) || hitsDot(b, d)) continue
      boxes.push(b)
      named.push(d)
      layer.append(h('text.map-label', { x, y, 'text-anchor': anchor }, text))
      break
    }
  }
  return layer
}

/* ── web-vital threshold track ───────────────────────────── */

export function vitalTrack(metric, v) {
  const t = VITALS[metric]
  const end = Math.max(t.poor * 1.5, (v ?? 0) * 1.08)
  const w = (a) => `${(a / end) * 100}%`
  const status = vitalStatus(metric, v)
  return h(
    'div.vtrack',
    { 'aria-hidden': 'true' },
    h('span.vz.vz-good', { style: { width: w(t.good) } }),
    h('span.vz.vz-warn', { style: { width: w(t.poor - t.good) } }),
    h('span.vz.vz-poor', { style: { width: w(end - t.poor) } }),
    v !== null && v !== undefined ? h(`span.vmark.vm-${status}`, { style: { left: w(Math.min(v, end)) } }) : null,
  )
}
