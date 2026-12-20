import { m } from 'framer-motion'
import type { ReactNode } from 'react'

type Props = {
  index: string
  kicker: string
  title: ReactNode
  aside?: ReactNode
  className?: string
}

/**
 * Section header: designator + trace rule, then a title that "powers on"
 * with a short flicker the first time it scrolls into view.
 */
export default function SectionHeading({ index, kicker, title, aside, className = '' }: Props) {
  return (
    <header className={`mb-12 md:mb-16 ${className}`}>
      <div className="mb-6 flex items-center gap-4">
        <span className="font-mono text-label text-accent">{index}</span>
        <span className="label text-ink-soft">{kicker}</span>
        <m.span
          aria-hidden="true"
          className="trace-line h-px flex-1 origin-left"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '0px 0px 120px 0px' }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
        <span aria-hidden="true" className="h-2 w-2 rotate-45 border border-accent" />
      </div>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <m.h2
          className="max-w-4xl font-display text-[clamp(2.25rem,5.2vw,4.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.01em] text-ink text-balance"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: [0, 1, 0.25, 1, 0.6, 1] }}
          viewport={{ once: true, margin: '0px 0px 120px 0px' }}
          transition={{ duration: 0.7, times: [0, 0.2, 0.35, 0.55, 0.7, 1] }}
        >
          {title}
        </m.h2>
        {aside && <div className="max-w-sm text-ink-soft md:text-right">{aside}</div>}
      </div>
    </header>
  )
}
