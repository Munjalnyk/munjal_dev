import { AnimatePresence, m } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { testimonials } from '@/data'
import Img from './ui/Img'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

const initials = (name: string) =>
  name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export default function Testimonials() {
  const [open, setOpen] = useState<string | null>(null)

  return (
    <section id="references" className="relative py-section">
      <div aria-hidden="true" className="via-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(transparent,#000_20%,#000_80%,transparent)]" />
      <div className="container-page relative">
        <SectionHeading
          index="06"
          kicker="References"
          title={
            <>
              In their <span className="text-accent">words</span>
            </>
          }
        />

        <ul className="grid gap-6 md:grid-cols-2">
          {testimonials.map((t, i) => {
            const isOpen = open === t.name
            return (
              <Reveal as="li" key={t.name} delay={(i % 2) * 0.08}>
                <figure className="panel silk-hover relative flex h-full flex-col p-6 md:p-9">
                  <span aria-hidden="true" className="silk pointer-events-none absolute inset-2" />
                  <span aria-hidden="true" className="font-display text-6xl leading-none text-accent">
                    &ldquo;
                  </span>
                  <blockquote className="-mt-4">
                    <p className="font-display text-[1.45rem] font-medium leading-snug text-ink md:text-[1.7rem]">
                      {t.highlight}
                    </p>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <m.div
                          id={`ref-${i}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="mt-6 border-l-2 border-accent/60 pl-4 leading-relaxed text-ink-soft">{t.quote}</p>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </blockquote>

                  <figcaption className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
                    <span className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                      {t.image ? (
                        <Img src={t.image} alt="" className="h-11 w-11 shrink-0 border border-line object-cover grayscale" sizes="44px" />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-line-strong font-display font-semibold text-accent">
                          {initials(t.name)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{t.name}</span>
                        <span className="block font-mono text-micro uppercase text-ink-faint">
                          {t.role} · {t.company}
                        </span>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : t.name)}
                      aria-expanded={isOpen}
                      aria-controls={`ref-${i}`}
                      className="flex shrink-0 items-center gap-2 border border-line px-3 py-2 font-mono text-micro uppercase text-ink-soft transition-colors hover:border-accent hover:text-ink"
                    >
                      {isOpen ? <Minus size={12} /> : <Plus size={12} />}
                      {isOpen ? 'Less' : 'Full reference'}
                    </button>
                  </figcaption>
                </figure>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
