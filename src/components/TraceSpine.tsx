import { m, useScroll, useSpring } from 'framer-motion'
import { useActiveSection } from '@/lib/hooks'
import { SECTIONS, scrollToId } from '@/lib/site'

const IDS = SECTIONS.map((s) => s.id)

/**
 * Scroll indicator styled as a PCB trace: on wide screens a vertical trace
 * with a via for every section; on smaller screens a thin bar under the nav.
 */
export default function TraceSpine() {
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const active = useActiveSection(IDS)

  return (
    <>
      <m.div
        aria-hidden="true"
        className="fixed inset-x-0 top-16 z-40 h-px origin-left bg-accent xl:hidden"
        style={{ scaleX: progress }}
      />

      <nav
        aria-label="Sections"
        className="fixed bottom-24 left-6 top-28 z-30 hidden w-6 flex-col items-center xl:flex 2xl:left-8"
      >
        <div className="absolute bottom-0 top-0 w-px bg-line" aria-hidden="true" />
        <m.div
          aria-hidden="true"
          className="absolute top-0 w-px origin-top bg-accent shadow-[0_0_8px_rgb(var(--c-accent)/0.8)]"
          style={{ scaleY: progress, height: '100%' }}
        />
        <ul className="relative flex h-full flex-col justify-between">
          {SECTIONS.map((s) => {
            const isActive = active === s.id
            return (
              <li key={s.id} className="group relative flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => scrollToId(s.id)}
                  aria-label={`${s.n} ${s.label}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative z-10 flex h-4 w-4 items-center justify-center rounded-full border transition-all duration-300 ${
                    isActive ? 'scale-110 border-accent bg-bg' : 'border-line-strong bg-bg hover:border-accent'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${isActive ? 'bg-accent' : 'bg-line-strong group-hover:bg-accent'}`}
                  />
                </button>
                <span
                  className={`pointer-events-none absolute left-7 -translate-x-1 whitespace-nowrap border border-line bg-bg px-2 py-1 font-mono text-micro uppercase opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 ${
                    isActive ? 'text-accent' : 'text-ink-soft'
                  }`}
                >
                  {s.n} {s.label}
                </span>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}
