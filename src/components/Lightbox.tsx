import { m } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { gallery } from '@/data'
import { useScrollLock } from '@/lib/hooks'
import Img from './ui/Img'

type Props = { index: number; onIndex: (i: number) => void; onClose: () => void }

export default function Lightbox({ index, onIndex, onClose }: Props) {
  const item = gallery[index]
  const closeRef = useRef<HTMLButtonElement>(null)
  const startX = useRef<number | null>(null)
  useScrollLock(true)

  const go = (d: number) => onIndex((index + d + gallery.length) % gallery.length)

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${gallery.length}: ${item.caption}`}
      className="fixed inset-0 z-[110] flex flex-col bg-[#020604]/95 backdrop-blur"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 font-mono text-micro uppercase text-white/70 md:px-8">
        <span>
          <span className="text-[#e2b65c]">{String(index + 1).padStart(2, '0')}</span> / {gallery.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center border border-white/20 text-white hover:border-[#e2b65c] hover:text-[#e2b65c]"
          aria-label="Close photo"
        >
          <X size={18} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20" onClick={onClose}>
        <m.div
          key={item.src}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="flex max-h-full items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <Img
            src={item.src}
            alt={item.caption}
            priority
            sizes="100vw"
            className="max-h-[78vh] w-auto max-w-full border border-white/10 object-contain"
            draggable={false}
          />
        </m.div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            go(-1)
          }}
          className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white hover:border-[#e2b65c] hover:text-[#e2b65c] md:left-6 md:flex"
          aria-label="Previous photo"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            go(1)
          }}
          className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white hover:border-[#e2b65c] hover:text-[#e2b65c] md:right-6 md:flex"
          aria-label="Next photo"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <p className="px-4 py-5 text-center font-mono text-label uppercase text-white/80 md:px-8">{item.caption}</p>
    </m.div>
  )
}
