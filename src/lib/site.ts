export const SECTIONS = [
  { id: 'about', label: 'Profile', n: '01' },
  { id: 'projects', label: 'Builds', n: '02' },
  { id: 'experience', label: 'Timeline', n: '03' },
  { id: 'skills', label: 'Skills', n: '04' },
  { id: 'credentials', label: 'Credentials', n: '05' },
  { id: 'references', label: 'References', n: '06' },
  { id: 'gallery', label: 'Bench log', n: '07' },
  { id: 'contact', label: 'Contact', n: '08' },
] as const

export const NAV_LINKS = ['projects', 'experience', 'skills', 'credentials', 'contact'] as const

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

export const PALETTE_EVENT = 'mn:palette'
export const openPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT))

export const projectHash = (slug: string) => `#/projects/${slug}`

/** Opens a project case study (handled by the router in App). */
export function openProject(slug: string) {
  if (window.location.hash !== projectHash(slug)) window.location.hash = projectHash(slug)
}

export function closeProject() {
  if (!window.location.hash.startsWith('#/projects/')) return
  history.replaceState(null, '', window.location.pathname + window.location.search)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
