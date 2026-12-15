import { m, useInView } from 'framer-motion'
import { ArrowDown, ArrowUpRight, FileText } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { projects, type Project } from '@/data'
import { usePrefersReducedMotion } from '@/lib/hooks'
import { projectHash } from '@/lib/site'
import { useTilt } from '@/lib/useTilt'
import Img from './ui/Img'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

const SolarflowSim = lazy(() => import('./SolarflowSim'))

export const projectIndex = (slug: string) => projects.findIndex((p) => p.slug === slug)
const designator = (slug: string) => `B${String(projectIndex(slug) + 1).padStart(2, '0')}`

function Meta({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-micro uppercase text-ink-faint">
      <span className="text-gold">{designator(p.slug)}</span>
      {p.year && <span>{p.year}</span>}
      <span className="border border-line px-1.5 py-0.5 text-ink-soft">{p.status}</span>
    </div>
  )
}

function FeaturedProject({ p }: { p: Project }) {
  const reduced = usePrefersReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const inView = useInView(videoRef, { margin: '0px 0px -15% 0px' })
  const simRef = useRef<HTMLDivElement>(null)
  const simNear = useInView(simRef, { once: true, margin: '600px 0px' })

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (inView && !reduced) v.play().catch(() => {})
    else v.pause()
  }, [inView, reduced])

  return (
    <article className="panel relative overflow-hidden" aria-labelledby={`p-${p.slug}`}>
      <div className="grid lg:grid-cols-[minmax(0,380px)_1fr]">
        <div className="relative flex items-center justify-center border-b border-line bg-[#050c09] p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <div aria-hidden="true" className="via-grid absolute inset-0 opacity-30" />
          {p.video ? (
            <div className="relative w-full max-w-[290px]">
              <video
                ref={videoRef}
                src={p.video.src}
                poster={p.video.poster}
                muted
                loop
                playsInline
                preload="none"
                controls={reduced}
                width={432}
                height={768}
                aria-label={`${p.title} prototype running on the bench`}
                className="block aspect-[9/16] w-full border border-[#21402f] bg-black object-cover"
              />
              <span className="absolute left-3 top-3 flex items-center gap-2 bg-black/70 px-2 py-1 font-mono text-micro uppercase text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff5a4f]" />
                Bench capture
              </span>
            </div>
          ) : (
            p.image && <Img src={p.image} alt={p.title} className="w-full object-cover" sizes="380px" />
          )}
        </div>

        <div className="flex flex-col p-6 sm:p-8 lg:p-12">
          <div className="flex flex-wrap items-center gap-3">
            <span className="chamfer bg-gold px-2.5 py-1 font-mono text-micro font-semibold uppercase text-[#091410]">
              New · Featured build
            </span>
            <Meta p={p} />
          </div>
          <h3
            id={`p-${p.slug}`}
            className="mt-6 font-display text-[clamp(2.5rem,5vw,4.25rem)] font-bold uppercase leading-[0.9] text-ink"
          >
            {p.title}
          </h3>
          <p className="mt-3 font-display text-xl text-gold-alt md:text-2xl">{p.tagline}</p>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink-soft text-pretty">{p.summary}</p>

          {p.highlights && (
            <ul className="mt-7 grid gap-x-8 gap-y-3 md:grid-cols-2">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[15px] leading-snug text-ink">
                  <span aria-hidden="true" className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                  {h}
                </li>
              ))}
            </ul>
          )}

          {p.stack && (
            <ul className="mt-7 flex flex-wrap gap-1.5" aria-label="Stack">
              {p.stack.map((s) => (
                <li key={s} className="border border-line-strong px-2 py-1 font-mono text-micro uppercase text-ink-soft">
                  {s}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-9">
            <a href={projectHash(p.slug)} className="btn-primary group">
              Read the case study
              <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            {p.sim && (
              <a
                href="#solarflow-sim"
                onClick={(e) => {
                  e.preventDefault()
                  simRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
                }}
                className="btn-ghost"
              >
                Run the simulation <ArrowDown size={14} />
              </a>
            )}
          </div>
        </div>
      </div>

      {p.sim === 'solarflow' && (
        <div ref={simRef} id="solarflow-sim" className="scroll-mt-24 border-t border-line bg-bg-subtle/40 p-6 sm:p-8 lg:p-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label text-gold">Interactive</p>
              <h4 className="mt-2 font-display text-2xl font-semibold uppercase text-ink md:text-3xl">
                Run a day on Solarflow
              </h4>
            </div>
            <p className="max-w-sm text-sm text-ink-faint">
              Drag across the chart to move through the day. Switch between solar-aware scheduling and fixed timers.
            </p>
          </div>
          {simNear ? (
            <Suspense fallback={<div className="h-[460px] animate-pulse bg-bg-card" />}>
              <SolarflowSim />
            </Suspense>
          ) : (
            <div className="h-[460px]" />
          )}
        </div>
      )}
    </article>
  )
}

function ProjectCard({ p }: { p: Project }) {
  const tilt = useTilt(5)
  return (
    <a
      href={projectHash(p.slug)}
      {...tilt}
      className="tilt silk-hover group relative flex h-full flex-col border border-line bg-bg-card shadow-[var(--shadow-card)] transition-colors hover:border-line-strong"
    >
      <span aria-hidden="true" className="silk pointer-events-none absolute -inset-[5px] z-10" />
      <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-bg-elevated">
        {p.image ? (
          <Img
            src={p.image}
            alt=""
            sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="via-grid h-full w-full" />
        )}
        <span className="tilt-glare pointer-events-none absolute inset-0" />
      </div>
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <Meta p={p} />
        <h3 className="mt-4 font-display text-[1.6rem] font-semibold uppercase leading-[1.02] text-ink">{p.title}</h3>
        <p className="mt-2 leading-snug text-ink-soft">{p.tagline}</p>
        <div className="mt-auto flex items-center justify-between pt-6">
          <span className="flex flex-wrap gap-x-2 font-mono text-micro uppercase text-ink-faint">
            {p.kind.slice(0, 3).join(' · ')}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-label uppercase text-gold">
            {p.docs?.length ? <FileText size={13} aria-label="Has documents" /> : null}
            Case study
            <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </a>
  )
}

export default function Projects() {
  const [filter, setFilter] = useState('All')

  const kinds = useMemo(() => {
    const count = new Map<string, number>()
    projects.forEach((p) => p.kind.forEach((k) => count.set(k, (count.get(k) ?? 0) + 1)))
    return ['All', ...[...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)]
  }, [])

  const visible = projects.filter((p) => filter === 'All' || p.kind.includes(filter))
  const featured = visible.filter((p) => p.featured)
  const rest = visible.filter((p) => !p.featured)

  return (
    <section id="projects" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="02"
          kicker="Selected builds"
          title={
            <>
              Things I&rsquo;ve <span className="text-gold">built</span>
            </>
          }
          aside={<p className="text-pretty">From a solar-aware home energy controller to SIL4 railway data — hardware that ships and keeps working.</p>}
        />

        <div className="mb-10 flex flex-wrap gap-2" role="group" aria-label="Filter builds">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={`border px-3 py-2 font-mono text-micro uppercase transition-colors ${
                filter === k
                  ? 'border-gold bg-gold text-[#091410]'
                  : 'border-line text-ink-faint hover:border-line-strong hover:text-ink'
              }`}
            >
              {k}
              {k !== 'All' && (
                <span className="ml-2 opacity-60">{projects.filter((p) => p.kind.includes(k)).length}</span>
              )}
            </button>
          ))}
        </div>

        {featured.map((p) => (
          <Reveal key={p.slug} className="mb-6">
            <FeaturedProject p={p} />
          </Reveal>
        ))}

        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {rest.map((p, i) => (
            <m.li
              key={`${filter}-${p.slug}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px 120px 0px' }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.07, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProjectCard p={p} />
            </m.li>
          ))}
          {filter === 'All' && (
            <li className="flex min-h-[220px] flex-col justify-between border border-dashed border-line-strong p-6">
              <span className="label">B{String(projects.length + 1).padStart(2, '0')} · Next build</span>
              <p className="font-display text-2xl font-semibold uppercase leading-tight text-ink-faint">
                On the bench now
                <span className="ml-1 inline-block h-[0.9em] w-[0.5em] translate-y-[0.1em] animate-blink bg-gold" />
              </p>
              <span className="font-mono text-micro uppercase text-ink-faint">More projects coming soon</span>
            </li>
          )}
        </ul>
        {visible.length === 0 && <p className="text-ink-faint">No builds with that tag yet.</p>}
      </div>
    </section>
  )
}
