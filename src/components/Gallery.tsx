import { AnimatePresence } from 'framer-motion'
import { Expand } from 'lucide-react'
import { lazy, Suspense, useState, type CSSProperties } from 'react'
import { gallery } from '@/data'
import Img, { imageMeta } from './ui/Img'
import SectionHeading from './ui/SectionHeading'

const Lightbox = lazy(() => import('./Lightbox'))

const ROWS = [
  gallery.map((g, i) => ({ ...g, i })).filter((_, i) => i % 2 === 0),
  gallery.map((g, i) => ({ ...g, i })).filter((_, i) => i % 2 === 1),
]

export default function Gallery() {
  const [index, setIndex] = useState<number | null>(null)

  return (
    <section id="gallery" className="relative overflow-hidden py-section">
      <div className="container-page">
        <SectionHeading
          index="07"
          kicker="Bench log"
          title={
            <>
              Behind the <span className="text-accent">scenes</span>
            </>
          }
          aside={<p className="font-mono text-label uppercase text-ink-faint">{gallery.length} frames · tap to open</p>}
        />
      </div>

      {/* z-35 lets the photo strip pass over the fixed section rail */}
      <div className="relative z-[35] flex flex-col gap-4">
        {ROWS.map((row, r) => (
          <div key={r} className="overflow-hidden motion-reduce:overflow-x-auto">
            <ul
              className={`flex w-max gap-4 pr-4 hover:[animation-play-state:paused] motion-reduce:animate-none ${
                r === 0 ? 'animate-marquee' : 'animate-marquee-reverse'
              }`}
              style={{ '--marquee-duration': r === 0 ? '90s' : '100s' } as CSSProperties}
            >
              {[...row, ...row].map((g, k) => {
                const meta = imageMeta(g.src)
                const clone = k >= row.length
                return (
                  <li key={`${g.src}-${k}`} aria-hidden={clone || undefined} className="shrink-0">
                    <button
                      type="button"
                      tabIndex={clone ? -1 : 0}
                      onClick={() => setIndex(g.i)}
                      aria-label={`Open photo: ${g.caption}`}
                      className="group relative block h-[200px] overflow-hidden border border-line bg-bg-card sm:h-[250px] lg:h-[290px]"
                      style={{ aspectRatio: meta ? `${meta.w} / ${meta.h}` : '4 / 3' }}
                    >
                      <Img
                        src={g.src}
                        alt=""
                        sizes="(min-width: 1024px) 660px, 460px"
                        className="h-full w-full object-cover transition-[transform,filter] duration-700 group-hover:scale-[1.03] [filter:saturate(0.85)] group-hover:[filter:saturate(1.05)]"
                      />
                      <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between gap-2 bg-gradient-to-t from-black/85 to-black/0 px-3 pb-2.5 pt-8 text-left font-mono text-micro uppercase text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        <span className="truncate">{g.caption}</span>
                        <Expand size={12} className="shrink-0" />
                      </span>
                      <span className="absolute left-2 top-2 bg-black/60 px-1.5 py-0.5 font-mono text-micro text-white/80">
                        {String(g.i + 1).padStart(2, '0')}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {index !== null && (
          <Suspense key="lightbox" fallback={null}>
            <Lightbox items={gallery} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />
          </Suspense>
        )}
      </AnimatePresence>
    </section>
  )
}
