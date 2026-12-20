// Dashboard shell: sign-in, navigation, the filter row and the router.
import { disposeCharts } from './charts.js'
import { AuthError, api, clear, fmtTimeSec, h, icon, isoDate, rangeLabel, setTZ } from './lib.js'
import { FILTERS, activeFilters, parseHash, patch, removeFilter, state } from './state.js'
import { KEEP_TRACKING, NAV, NOTRACK, PARENT, VIEWS, ls } from './views.js'

const app = document.getElementById('app')

/* ── theme ───────────────────────────────────────────────── */

const THEME_KEY = 'mn_admin_theme'
function applyTheme(t) {
  if (t) document.documentElement.dataset.theme = t
  else delete document.documentElement.dataset.theme
}
applyTheme(ls.get(THEME_KEY))
const isDark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches)
function themeButton() {
  const b = h('button.icon-btn', { type: 'button', 'aria-label': 'Switch light or dark theme', title: 'Light or dark' })
  const paint = () => b.replaceChildren(icon(isDark() ? 'sun' : 'moon', 16))
  b.onclick = () => {
    const next = isDark() ? 'light' : 'dark'
    ls.set(THEME_KEY, next)
    applyTheme(next)
    paint()
  }
  paint()
  return b
}

/* ── sign in ─────────────────────────────────────────────── */

function showLogin(message) {
  disposeCharts()
  document.title = 'Sign in · munjal.dev analytics'
  const pw = h('input.input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true, 'aria-label': 'Password', placeholder: 'Password' })
  const err = h('p.form-error', { role: 'alert' }, message ?? '')
  const submit = h('button.btn.primary', { type: 'submit' }, 'Sign in')
  const form = h(
    'form.login',
    {
      onsubmit: async (e) => {
        e.preventDefault()
        submit.disabled = true
        err.textContent = ''
        try {
          const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.value }) })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.error ?? 'Could not sign in')
          // the owner's own visits shouldn't count, unless they asked for that
          if (ls.get(KEEP_TRACKING) !== '1') ls.set(NOTRACK, '1')
          boot()
        } catch (ex) {
          err.textContent = ex.message
          submit.disabled = false
          pw.select()
        }
      },
    },
    h('div.brand', h('span.led.on'), h('span', 'munjal.dev'), h('b', 'analytics')),
    h('p.card-sub', 'Private dashboard. Sign in to see who visits the site.'),
    pw,
    submit,
    err,
  )
  clear(app).append(h('main.login-wrap', form))
  pw.focus()
}

/* ── shell ───────────────────────────────────────────────── */

let content
let toolbar
let navEl
let liveBadge

function shell() {
  navEl = h('nav.nav', { 'aria-label': 'Dashboard sections' })
  const navList = h('ul')
  for (const item of NAV) {
    if (!item) {
      navList.append(h('li.sep', { 'aria-hidden': 'true' }))
      continue
    }
    const [view, label, ic] = item
    navList.append(h('li', h('a', { href: `#/${view}`, dataset: { view } }, icon(ic, 16), h('span', label))))
  }
  liveBadge = h('a.live-badge', { href: '#/live', title: 'People on the site in the last 5 minutes' }, h('span.led'), h('span.live-n', '–'), ' live')
  const logout = h('button.icon-btn', {
    type: 'button',
    title: 'Sign out',
    'aria-label': 'Sign out',
    onclick: async () => {
      await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
      showLogin('Signed out.')
    },
  }, icon('log-out', 16))
  navEl.append(
    h('a.brand', { href: '#/overview' }, h('span.led.on'), h('span', 'munjal.dev'), h('b', 'analytics')),
    navList,
    h('div.nav-foot', liveBadge, h('div.nav-btns', themeButton(), logout)),
  )
  toolbar = h('div.toolbar')
  content = h('div.content', { id: 'content', tabindex: -1 })
  clear(app).append(h('div.app', navEl, h('main.main', toolbar, content)))
}

/* ── the filter row ──────────────────────────────────────── */

const RANGES = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['24h', 'Last 24 hours'],
  ['7d', 'Last 7 days'],
  ['30d', 'Last 30 days'],
  ['90d', 'Last 90 days'],
  ['12m', 'Last 12 months'],
  ['all', 'All time'],
]

function rangePicker() {
  const current = state.params.range ?? '7d'
  const label = current === 'custom' ? rangeLabel(state.lastRange) || 'Custom' : RANGES.find(([k]) => k === current)?.[1] ?? 'Last 7 days'
  const btn = h('button.btn.range-btn', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, icon('calendar', 15), label, icon('chevron-right', 14))
  const today = isoDate(Date.now())
  const from = h('input.input', { type: 'date', value: state.params.from ?? isoDate(Date.now() - 6 * 86400000), max: today, 'aria-label': 'From' })
  const to = h('input.input', { type: 'date', value: state.params.to ?? today, max: today, 'aria-label': 'To' })
  const menu = h(
    'div.menu',
    { hidden: true, role: 'menu' },
    RANGES.map(([k, name]) => h('button.menu-item', { type: 'button', role: 'menuitemradio', 'aria-checked': String(k === current), onclick: () => { close(); patch({ range: k === '7d' ? null : k, from: null, to: null, offset: null }) } }, h('span.check', k === current ? icon('check', 16) : null), name)),
    h(
      'form.menu-foot',
      { onsubmit: (e) => { e.preventDefault(); close(); patch({ range: 'custom', from: from.value, to: to.value, offset: null }) } },
      h('span.menu-label', 'Custom range'),
      h('div.menu-dates', from, h('span', '–'), to),
      h('button.btn.primary', { type: 'submit' }, 'Apply'),
    ),
  )
  const close = () => {
    menu.hidden = true
    btn.setAttribute('aria-expanded', 'false')
    document.removeEventListener('pointerdown', outside)
  }
  const outside = (e) => !wrap.contains(e.target) && close()
  btn.onclick = () => {
    const open = menu.hidden
    menu.hidden = !open
    btn.setAttribute('aria-expanded', String(open))
    if (open) {
      document.addEventListener('pointerdown', outside)
      menu.querySelector('[aria-checked="true"]')?.focus()
    } else close()
  }
  menu.onkeydown = (e) => {
    if (e.key === 'Escape') {
      close()
      btn.focus()
    }
  }
  const wrap = h('div.range', btn, menu)
  return wrap
}

function renderToolbar(view) {
  clear(toolbar)
  const v = VIEWS[view]
  const left = h('div.toolbar-left', h('h1', v?.title ?? 'Analytics'))
  if (v?.scoped) {
    left.append(rangePicker())
    const hosts = state.me?.hosts ?? []
    if (hosts.length > 1) {
      const sel = h(
        'select.input.select',
        { 'aria-label': 'Site', onchange: (e) => patch({ host: e.currentTarget.value || null }) },
        h('option', { value: '' }, 'All sites'),
        hosts.map((x) => h('option', { value: x.name, selected: state.params.host === x.name }, x.name)),
      )
      left.append(sel)
    }
    for (const k of activeFilters()) {
      if (k === 'host') continue
      left.append(h('button.filter-chip', { type: 'button', title: 'Remove filter', onclick: () => removeFilter(k) }, h('span', FILTERS[k]), h('b', state.params[k]), icon('x', 13)))
    }
  }
  const right = h('div.toolbar-right', h('span.updated', { id: 'updated' }), h('button.icon-btn', { type: 'button', title: 'Refresh', 'aria-label': 'Refresh', onclick: () => render(true) }, icon('refresh-cw', 15)))
  toolbar.append(left, right)
}

/* ── router ──────────────────────────────────────────────── */

let token = 0
let timer = 0

async function render(force = false) {
  const { view: raw, params } = parseHash()
  const view = VIEWS[raw] ? raw : 'overview'
  state.view = view
  state.params = params
  const v = VIEWS[view]
  document.title = `${v.title} · munjal.dev analytics`
  for (const a of navEl.querySelectorAll('a[data-view]')) a.toggleAttribute('aria-current', a.dataset.view === (PARENT[view] ?? view))
  renderToolbar(view)
  clearTimeout(timer)
  const mine = ++token
  content.classList.add('loading')
  try {
    const data = await v.load()
    if (mine !== token) return
    if (data?.range) state.lastRange = data.range
    renderToolbar(view)
    disposeCharts()
    const node = v.render(data)
    clear(content).append(node)
    const up = document.getElementById('updated')
    if (up) up.textContent = `Updated ${fmtTimeSec(Date.now())}`
    if (!force) content.focus({ preventScroll: true })
  } catch (err) {
    if (mine !== token) return
    if (err instanceof AuthError) return showLogin()
    disposeCharts()
    clear(content).append(h('section.card.wide', h('h3', 'Could not load this view'), h('p', err.message), h('button.btn', { type: 'button', onclick: () => render(true) }, 'Try again')))
  } finally {
    if (mine === token) {
      content.classList.remove('loading')
      if (v.refresh) timer = setTimeout(() => document.visibilityState === 'visible' ? render(true) : (timer = setTimeout(() => render(true), v.refresh)), v.refresh)
    }
  }
}

async function updateLive() {
  try {
    const d = await api('live')
    liveBadge.querySelector('.live-n').textContent = String(d.sessions.length)
    liveBadge.classList.toggle('on', d.sessions.length > 0)
  } catch {
    /* keep the last number */
  }
}

/* ── start ───────────────────────────────────────────────── */

let started = false
async function boot() {
  try {
    state.me = await api('me')
  } catch (err) {
    if (err instanceof AuthError) return showLogin()
    clear(app).append(h('main.login-wrap', h('div.login', h('h3', 'The analytics server did not answer'), h('p', err.message))))
    return
  }
  setTZ(state.me.tz)
  shell()
  if (!started) {
    started = true
    addEventListener('hashchange', () => {
      scrollTo({ top: 0 })
      render()
    })
    addEventListener('mn:refresh', () => render(true))
    setInterval(() => document.visibilityState === 'visible' && navEl?.isConnected && updateLive(), 30000)
  }
  updateLive()
  render()
}

boot()
