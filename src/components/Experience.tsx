import { m, useScroll, useSpring } from 'framer-motion'
import { useRef } from 'react'
import { experiences } from '@/data'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

export default function Experience() {
  const listRef = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 70%', 'end 60%'] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

  return (
    <section id="experience" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="03"
          kicker="Timeline"
          title="Experience & education"
          aside={<p className="font-mono text-label uppercase text-ink-faint">Work, then study</p>}
        />

        <ol ref={listRef} className="relative">
          <span aria-hidden="true" className="absolute bottom-0 left-[11.5px] top-0 w-px bg-line md:left-[243.5px]" />
          <m.span
            aria-hidden="true"
            style={{ scaleY: fill }}
            className="absolute bottom-0 left-[11.5px] top-0 w-px origin-top bg-accent shadow-[0_0_10px_rgb(var(--c-accent)/0.7)] md:left-[243.5px]"
          />

          {experiences.map((e) => {
            const edu = e.type === 'education'
            return (
              <li key={`${e.company}-${e.role}`} className="relative grid grid-cols-[24px_1fr] gap-x-6 pb-14 last:pb-0 md:grid-cols-[13rem_24px_1fr]">
                <Reveal className="col-start-2 row-start-1 mb-3 md:col-start-1 md:mb-0 md:pt-1 md:text-right">
                  <p className="font-mono text-label uppercase text-accent">{e.duration}</p>
                  <p className="mt-1 font-mono text-micro uppercase text-ink-faint">{e.location}</p>
                </Reveal>

                <div className="col-start-1 row-span-2 row-start-1 flex justify-center pt-1 md:col-start-2">
                  <m.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, margin: '0px 0px -30% 0px' }}
                    transition={{ duration: 0.4, delay: 0.05 }}
                    className={`relative z-10 flex h-6 w-6 items-center justify-center border bg-bg ${
                      edu ? 'rounded-full border-line-strong' : 'border-accent'
                    }`}
                    title={edu ? 'Education' : 'Work'}
                  >
                    <span className={`h-2 w-2 ${edu ? 'rounded-full bg-ink-faint' : 'bg-accent'}`} />
                  </m.span>
                </div>

                <Reveal delay={0.05} className="col-start-2 md:col-start-3">
                  <article>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono text-label uppercase text-ink-soft">{e.company}</span>
                      <span className={`font-mono text-micro uppercase ${edu ? 'text-ink-faint' : 'text-signal'}`}>
                        [{edu ? 'EDU' : 'WORK'}]
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-semibold uppercase leading-tight text-ink md:text-[1.75rem]">
                      {e.role}
                    </h3>
                    <p className="mt-2 font-mono text-label text-ink-faint">{e.description}</p>
                    {e.bullets.length > 0 && (
                      <ul className="mt-5 space-y-2.5">
                        {e.bullets.map((b) => (
                          <li key={b} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                            <span aria-hidden="true" className="mt-[0.6em] h-1 w-2 shrink-0 bg-accent/70" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tags">
                      {e.tags.map((t) => (
                        <li key={t} className="border border-line px-2 py-1 font-mono text-micro uppercase text-ink-faint">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
