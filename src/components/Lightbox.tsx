import { m } from 'framer-motion'
import { ChevronLeft, ChevronRight, ExternalLink, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { track } from '@/lib/analytics'
import { useScrollLock } from '@/lib/hooks'
import Img, { imageMeta } from './ui/Img'

export type LightboxItem = { src: string; caption: string; alt?: string }

type Props = {
  items: LightboxItem[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}

/** Largest size we can show: the biggest WebP (schematics go up to 2400 px),
 *  or the original for images that are served as supplied. */
const zoomWidth = (src: string) => {
  const meta = imageMeta(src)
  if (!meta) return 0
  return meta.widths.length ? Math.max(...meta.widths) : meta.w
}

export default function Lightbox({ items, index, onIndex, onClose }: Props) {
  const item = items[index]
  const closeRef = useRef<HTMLButtonElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const startX = useRef<number | null>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null)
  const anchor = useRef<{ fx: number; fy: number; cx: number; cy: number } | null>(null)
  const [zoom, setZoom] = useState(false)
  useScrollLock(true)

  const zw = zoomWidth(item.src)
  // only worth zooming when the image is much larger than the screen
  const canZoom = zw > 0 && zw > window.innerWidth * 1.15
  const count = items.length

  // which figures get opened full size, and which ones people flick through to
  useEffect(() => {
    if (item) track('lightbox_view', item.caption?.slice(0, 120) || item.src.split('/').pop())
  }, [item])

  const go = (d: number) => {
    setZoom(false)
    onIndex((index + d + count) % count)
  }

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoom) setZoom(false)
        else onClose()
      }
      if (zoom) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* keep the clicked point under the pointer when zooming in */
  useLayoutEffect(() => {
    const stage = stageRef.current
    const a = anchor.current
    if (!stage || !zoom) return
    const img = stage.querySelector('img')
    if (!img) return
    if (a) {
      stage.scrollLeft = a.fx * img.offsetWidth - a.cx
      stage.scrollTop = a.fy * img.offsetHeight - a.cy
    } else {
      stage.scrollLeft = (img.offsetWidth - stage.clientWidth) / 2
      stage.scrollTop = (img.offsetHeight - stage.clientHeight) / 2
    }
    anchor.current = null
  }, [zoom])

  const toggleZoom = (e?: { clientX: number; clientY: number; currentTarget: Element }) => {
    if (!canZoom) return
    if (!zoom && e && stageRef.current) {
      const r = e.currentTarget.getBoundingClientRect()
      const s = stageRef.current.getBoundingClientRect()
      anchor.current = {
        fx: (e.clientX - r.left) / r.width,
        fy: (e.clientY - r.top) / r.height,
        cx: e.clientX - s.left,
        cy: e.clientY - s.top,
      }
    }
    setZoom((z) => !z)
  }

  /* drag to pan while zoomed (mouse / pen; touch scrolls natively) */
  const onStageDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (!zoom || e.pointerType === 'touch' || !stageRef.current) return
    drag.current = { x: e.clientX, y: e.clientY, left: stageRef.current.scrollLeft, top: stageRef.current.scrollTop, moved: false }
  }
  const onStageMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || !stageRef.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true
    stageRef.current.scrollLeft = d.left - dx
    stageRef.current.scrollTop = d.top - dy
  }

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${index + 1} of ${count}: ${item.caption}`}
      className="fixed inset-0 z-[110] flex flex-col bg-[#0b0b0a]/95 backdrop-blur"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onPointerDown={(e) => (startX.current = zoom ? null : e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 50 && count > 1) go(dx < 0 ? 1 : -1)
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 font-mono text-micro uppercase text-white/70 md:px-8">
        <span className="tabular">
          <span className="text-[#ff5722]">{String(index + 1).padStart(2, '0')}</span> / {String(count).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-2">
          {canZoom && (
            <button
              type="button"
              onClick={() => toggleZoom()}
              className="flex h-10 items-center gap-2 border border-white/20 px-3 text-white hover:border-[#ff5722] hover:text-[#ff5722]"
              aria-pressed={zoom}
            >
              {zoom ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
              <span className="hidden sm:inline">{zoom ? 'Fit' : 'Zoom'}</span>
            </button>
          )}
          <a
            href={item.src}
            target="_blank"
            rel="noopener"
            className="flex h-10 items-center gap-2 border border-white/20 px-3 text-white hover:border-[#ff5722] hover:text-[#ff5722]"
            aria-label="Open the original image in a new tab"
          >
            <ExternalLink size={14} />
            <span className="hidden sm:inline">Original</span>
          </a>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center border border-white/20 text-white hover:border-[#ff5722] hover:text-[#ff5722]"
            aria-label="Close image"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`relative min-h-0 flex-1 ${zoom ? 'cursor-grab overflow-auto overscroll-contain active:cursor-grabbing' : 'flex items-center justify-center px-4 md:px-20'}`}
        onClick={zoom ? undefined : onClose}
        onPointerDown={onStageDown}
        onPointerMove={onStageMove}
        onPointerUp={() => setTimeout(() => (drag.current = null))}
        onPointerCancel={() => (drag.current = null)}
      >
        <m.div
          key={item.src}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className={zoom ? 'w-max p-4 md:p-8' : 'flex max-h-full items-center justify-center'}
          onClick={(e) => e.stopPropagation()}
        >
          <Img
            src={item.src}
            alt={item.alt ?? item.caption}
            priority
            sizes={zoom ? `${zw}px` : '100vw'}
            onClick={(e) => {
              if (drag.current?.moved) return
              toggleZoom(e)
            }}
            style={zoom ? { width: zw, maxWidth: 'none', height: 'auto' } : undefined}
            className={
              zoom
                ? 'block border border-white/10 bg-white'
                : `max-h-[76vh] w-auto max-w-full border border-white/10 object-contain ${canZoom ? 'cursor-zoom-in' : ''}`
            }
            draggable={false}
          />
        </m.div>

        {!zoom && count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                go(-1)
              }}
              className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white hover:border-[#ff5722] hover:text-[#ff5722] md:left-6 md:flex"
              aria-label="Previous image"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                go(1)
              }}
              className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white hover:border-[#ff5722] hover:text-[#ff5722] md:right-6 md:flex"
              aria-label="Next image"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      <p className="mx-auto max-w-4xl px-4 py-4 text-center text-sm leading-snug text-white/80 md:px-8">{item.caption}</p>
    </m.div>
  )
}
