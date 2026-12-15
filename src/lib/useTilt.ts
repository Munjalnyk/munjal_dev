import type { PointerEvent } from 'react'
import { useFinePointer, usePrefersReducedMotion } from './hooks'

/** Pointer-driven 3D tilt. Spread the returned handlers on an element with the `tilt` class. */
export function useTilt(max = 6) {
  const fine = useFinePointer()
  const reduced = usePrefersReducedMotion()
  const enabled = fine && !reduced

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!enabled) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
  }
  const onPointerLeave = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  return { onPointerMove, onPointerLeave }
}
