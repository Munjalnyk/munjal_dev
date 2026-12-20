// Where the dashboard is: view, id and query, all kept in the URL hash so any view can be bookmarked.

export const FILTERS = {
  host: 'Site',
  page: 'Page',
  source: 'Source',
  medium: 'Channel',
  ref: 'Ref code',
  country: 'Country',
  region: 'Region',
  city: 'City',
  org: 'Network',
  device: 'Device',
  browser: 'Browser',
  os: 'OS',
  visitor: 'Visitor',
}
const KEEP = ['range', 'from', 'to', ...Object.keys(FILTERS)]

export const state = { view: 'overview', params: {}, me: null }

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '')
  const [path, qs = ''] = raw.split('?')
  const params = Object.fromEntries(new URLSearchParams(qs))
  if (!params.range) params.range = '7d'
  return { view: path || 'overview', params }
}

/** Link to a view. By default the range and filters come along. */
export function href(view, params = {}, keep = true) {
  const base = keep ? Object.fromEntries(KEEP.filter((k) => state.params[k]).map((k) => [k, state.params[k]])) : {}
  const merged = { ...base, ...params }
  if (merged.range === '7d') delete merged.range
  if (merged.range !== 'custom') {
    delete merged.from
    delete merged.to
  }
  const qs = new URLSearchParams(Object.entries(merged).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()
  return `#/${view}${qs ? `?${qs}` : ''}`
}

export const go = (view, params, keep) => {
  location.hash = href(view, params, keep)
}

/** Same view, some params changed (null removes one) */
export function patch(changes) {
  const next = { ...state.params, ...changes }
  for (const [k, v] of Object.entries(changes)) if (v === null) delete next[k]
  location.hash = href(state.view, next, false)
}

export const addFilter = (key, value) => patch({ [key]: value, offset: null })
export const removeFilter = (key) => patch({ [key]: null, offset: null })

/** The query every data request sends: range and filters */
export function query(extra = {}) {
  const out = {}
  for (const k of KEEP) if (state.params[k]) out[k] = state.params[k]
  return { ...out, ...extra }
}

export const activeFilters = () => Object.keys(FILTERS).filter((k) => state.params[k])
