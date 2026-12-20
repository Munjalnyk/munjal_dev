import { useSyncExternalStore } from 'react'
import { track } from './analytics'

export type Theme = 'light' | 'dark'

const THEME_COLORS: Record<Theme, string> = { dark: '#111110', light: '#f6f5f0' }

function read(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark'
}

const listeners = new Set<() => void>()

function apply(next: Theme) {
  const root = document.documentElement
  root.classList.add('no-transitions')
  root.classList.toggle('light', next === 'light')
  document.getElementById('meta-theme-color')?.setAttribute('content', THEME_COLORS[next])
  try {
    localStorage.setItem('theme', next)
  } catch {
    /* storage unavailable — theme still applies for this visit */
  }
  listeners.forEach((l) => l())
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('no-transitions')))
}

/**
 * Switch theme. Where the View Transitions API exists, the new theme is
 * revealed as a circle growing from (x, y).
 */
export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  track('theme_toggle', next)
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduced || !origin) {
    apply(next)
    return
  }
  const { x, y } = origin
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  // marks this transition as a theme switch, so the page-to-page fade in CSS stays out of it
  const root = document.documentElement
  root.classList.add('vt-theme')
  const t = doc.startViewTransition(() => apply(next))
  t.finished.finally(() => root.classList.remove('vt-theme')).catch(() => {})
  t.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => 'dark',
  )
}
