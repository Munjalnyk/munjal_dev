import { m } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, Users, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { projects } from '@/data'
import { track } from '@/lib/analytics'
import { useScrollLock } from '@/lib/hooks'
import { projectHash } from '@/lib/site'
import Img from './ui/Img'
import SpecRows from './ui/SpecRows'

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])'

export default function ProjectModal({ slug, onClose }: { slug: string; onClose: () => void }) {
  const index = projects.findIndex((p) => p.slug === slug)
  const p = projects[index]
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useScrollLock(true)

  const prev = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]

  /* focus management: focus the dialog, restore focus when it closes */
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0 })
    track('project_open', p?.title ?? slug)
  }, [slug])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea, select')
      if (e.key === 'Escape') onClose()
      else if (!typing && e.key === 'ArrowRight') window.location.replace(projectHash(next.slug))
      else if (!typing && e.key === 'ArrowLeft') window.location.replace(projectHash(prev.slug))
      else if (e.key === 'Tab' && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, next.slug, prev.slug])

  if (!p) return null
  const designator = `B${String(index + 1).padStart(2, '0')}`

  return (
    <m.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b0b0a]/70 backdrop-blur-sm md:items-center md:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
    >
      <m.div
        ref={dialogRef}
        data-track-view={`project:${slug}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative max-h-[94vh] w-full max-w-[1120px] overflow-y-auto overscroll-contain border border-line-strong bg-bg shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-bg/90 px-5 py-3 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3 font-mono text-micro uppercase text-ink-faint">
            <span className="text-accent">{designator}</span>
            <span className="truncate">Case study · {p.title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={projectHash(prev.slug)}
              onClick={(e) => {
                e.preventDefault()
                window.location.replace(projectHash(prev.slug))
              }}
              className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft hover:border-accent hover:text-accent"
              aria-label={`Previous: ${prev.title}`}
            >
              <ArrowLeft size={15} />
            </a>
            <a
              href={projectHash(next.slug)}
              onClick={(e) => {
                e.preventDefault()
                window.location.replace(projectHash(next.slug))
              }}
              className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft hover:border-accent hover:text-accent"
              aria-label={`Next: ${next.title}`}
            >
              <ArrowRight size={15} />
            </a>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="ml-2 flex h-9 w-9 items-center justify-center bg-ink text-bg hover:bg-accent"
              aria-label="Close case study"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="px-5 pb-10 pt-8 md:px-10 md:pt-10">
          <div className="flex flex-wrap items-center gap-3 font-mono text-micro uppercase text-ink-faint">
            {p.kind.map((k) => (
              <span key={k} className="border border-line px-2 py-1">
                {k}
              </span>
            ))}
          </div>
          <h2 id="project-title" className="mt-5 font-display text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.92] text-ink">
            {p.title}
          </h2>
          <p className="mt-3 font-display text-xl text-accent-alt md:text-2xl">{p.tagline}</p>

          <div className="mt-8 overflow-hidden border border-line bg-[#0b0b0a]">
            {p.video ? (
              <video
                key={p.video.src}
                src={p.video.src}
                poster={p.video.poster}
                controls
                muted
                loop
                playsInline
                autoPlay
                preload="metadata"
                className="mx-auto block max-h-[70vh] w-auto max-w-full"
              />
            ) : p.image ? (
              <Img
                key={p.image}
                src={p.image}
                alt={p.imageAlt ?? p.title}
                sizes="(min-width: 1120px) 1100px, 100vw"
                priority
                className={`mx-auto block max-h-[70vh] w-auto max-w-full object-contain ${p.imageFit === 'contain' ? 'bg-[#f4f4f4] p-3' : ''}`}
              />
            ) : null}
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
            <div>
              <h3 className="label mb-3 text-accent">Overview</h3>
              <p className="text-lg leading-relaxed text-ink-soft text-pretty">{p.summary}</p>

              {p.team && (
                <p className="mt-6 flex gap-3 border-l-2 border-accent/60 pl-4 text-sm leading-snug text-ink-soft">
                  <Users size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>{p.team}.</span>
                </p>
              )}

              {p.specs && (
                <>
                  <h3 className="label mb-2 mt-10 text-accent">Key numbers</h3>
                  <SpecRows specs={p.specs} />
                </>
              )}

              {p.highlights && (
                <>
                  <h3 className="label mb-4 mt-10 text-accent">Highlights</h3>
                  <ul className="space-y-3">
                    {p.highlights.map((h, i) => (
                      <li key={h} className="flex gap-4 border-b border-line pb-3 text-ink">
                        <span className="font-mono text-micro text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside>
              <dl className="border-t border-line">
                {[
                  ['Year', p.year],
                  ['Status', p.status],
                  ['Role', p.role],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b border-line py-3">
                      <dt className="label">{k}</dt>
                      <dd className="text-right text-ink">{v}</dd>
                    </div>
                  ))}
              </dl>
              {p.stack && (
                <>
                  <p className="label mb-3 mt-6">Stack</p>
                  <ul className="flex flex-wrap gap-1.5">
                    {p.stack.map((s) => (
                      <li key={s} className="border border-line-strong px-2 py-1 font-mono text-micro uppercase text-ink-soft">
                        {s}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {(p.page || p.link || p.docs?.length) && (
                <div className="mt-8 flex flex-col gap-2">
                  {p.page && (
                    <a href={p.page} className="btn-primary justify-between">
                      Read the full write-up <ArrowUpRight size={14} />
                    </a>
                  )}
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noreferrer" className="btn-primary justify-between">
                      Visit project <ArrowUpRight size={14} />
                    </a>
                  )}
                  {p.docs?.map((d) => (
                    <a key={d.href} href={d.href} target="_blank" rel="noreferrer" className="btn-ghost justify-between">
                      <span className="flex items-center gap-2">
                        <FileText size={14} /> {d.label}
                      </span>
                      <ArrowUpRight size={14} />
                    </a>
                  ))}
                </div>
              )}
            </aside>
          </div>

          <nav className="mt-14 grid gap-px border border-line bg-line sm:grid-cols-2" aria-label="More builds">
            {[
              ['Previous', prev],
              ['Next', next],
            ].map(([label, q]) => {
              const proj = q as (typeof projects)[number]
              return (
                <a
                  key={label as string}
                  href={projectHash(proj.slug)}
                  onClick={(e) => {
                    e.preventDefault()
                    window.location.replace(projectHash(proj.slug))
                  }}
                  className={`group bg-bg p-5 transition-colors hover:bg-bg-card ${label === 'Next' ? 'sm:text-right' : ''}`}
                >
                  <span className="label">{label as string}</span>
                  <span className="mt-2 block font-display text-lg font-semibold uppercase text-ink group-hover:text-accent">
                    {proj.title}
                  </span>
                </a>
              )
            })}
          </nav>
        </div>
      </m.div>
    </m.div>
  )
}
