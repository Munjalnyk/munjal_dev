import { m, useInView } from 'framer-motion'
import { ArrowUpRight, FileText, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { personalInfo, projects, type Project } from '@/data'
import { usePrefersReducedMotion } from '@/lib/hooks'
import { projectHref } from '@/lib/site'
import { useTilt } from '@/lib/useTilt'
import BoardFlip from './ui/BoardFlip'
import Img from './ui/Img'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'
import SpecRows from './ui/SpecRows'
import { track } from '@/lib/analytics'

export const projectIndex = (slug: string) => projects.findIndex((p) => p.slug === slug)
const designator = (slug: string) => `B${String(projectIndex(slug) + 1).padStart(2, '0')}`

function Meta({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-micro uppercase text-ink-faint">
      <span className="text-accent">{designator(p.slug)}</span>
      {p.year && <span>{p.year}</span>}
      <span className="border border-line px-1.5 py-0.5 text-ink-soft">{p.status}</span>
    </div>
  )
}

function BenchVideo({ p }: { p: Project & { video: { src: string; poster: string } } }) {
  const reduced = usePrefersReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const inView = useInView(videoRef, { margin: '0px 0px -15% 0px' })

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (inView && !reduced) v.play().catch(() => {})
    else v.pause()
  }, [inView, reduced])

  return (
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
        className="block aspect-[9/16] w-full border border-[#2c2c29] bg-black object-cover"
      />
      <span className="absolute left-3 top-3 flex items-center gap-2 bg-black/70 px-2 py-1 font-mono text-micro uppercase text-white">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff5a4f]" />
        Bench capture
      </span>
    </div>
  )
}

function FeaturedProject({ p, lead }: { p: Project; lead: boolean }) {
  const href = projectHref(p)
  const flip = !p.video && p.image && p.imageBack
  return (
    <article className="panel relative overflow-hidden" aria-labelledby={`p-${p.slug}`}>
      <div className={`grid ${p.video ? 'lg:grid-cols-[minmax(0,380px)_1fr]' : 'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]'}`}>
        <div className="relative flex items-center justify-center border-b border-line bg-[#0b0b0a] p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <div aria-hidden="true" className="via-grid absolute inset-0 opacity-30" />
          {p.video ? (
            <BenchVideo p={{ ...p, video: p.video }} />
          ) : flip ? (
            <BoardFlip
              front={p.image!}
              back={p.imageBack!}
              frontAlt={p.imageAlt ?? p.title}
              backAlt={`The other side of the ${p.title} board`}
              sizes="(min-width: 1024px) 50vw, 100vw"
              outline={[2.16, 2.77, 2.25, 2.88]}
              dims={['76.6 mm', '59.1 mm']}
              className="relative w-full max-w-[640px] border border-[#2c2c29]"
            />
          ) : (
            p.image && <Img src={p.image} alt={p.imageAlt ?? p.title} className="relative w-full object-cover" sizes="50vw" />
          )}
        </div>

        <div className="flex flex-col p-6 sm:p-8 lg:p-12">
          <div className="flex flex-wrap items-center gap-3">
            <span className="chamfer bg-btn px-2.5 py-1 font-mono text-micro font-semibold uppercase text-btn-ink">
              {lead ? 'New · Featured build' : 'Featured build'}
            </span>
            <Meta p={p} />
          </div>
          <h3
            id={`p-${p.slug}`}
            className="mt-6 font-display text-[clamp(2.4rem,4.6vw,4rem)] font-bold uppercase leading-[0.9] text-ink"
          >
            {p.title}
          </h3>
          <p className="mt-3 font-display text-xl text-accent-alt md:text-2xl">{p.tagline}</p>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink-soft text-pretty">{p.summary}</p>

          {p.team && (
            <p className="mt-5 flex max-w-2xl gap-3 border-l-2 border-accent/60 pl-4 text-sm leading-snug text-ink-soft">
              <Users size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="font-mono text-micro uppercase text-ink-faint">Team · </span>
                {p.team}. My part: {p.role?.toLowerCase()}.
              </span>
            </p>
          )}

          {p.specs && <SpecRows specs={p.specs} className="mt-7" />}

          {p.highlights && (
            <ul className="mt-7 grid gap-x-8 gap-y-3 md:grid-cols-2">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[15px] leading-snug text-ink">
                  <span aria-hidden="true" className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" />
                  {h}
                </li>
              ))}
            </ul>
          )}

          {p.stack && (
            <ul className="mt-7 flex flex-wrap gap-1.5" aria-label="Tags">
              {p.stack.map((s) => (
                <li key={s} className="border border-line-strong px-2 py-1 font-mono text-micro uppercase text-ink-soft">
                  {s}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-9">
            <a href={href} className="btn-primary group">
              {p.page ? 'Read the full write-up' : 'Read the case study'}
              <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            {p.cta && (
              <a href={p.cta.href} className="btn-ghost">
                {p.cta.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function ProjectCard({ p }: { p: Project }) {
  const tilt = useTilt(5)
  const contain = p.imageFit === 'contain'
  return (
    <a
      href={projectHref(p)}
      {...tilt}
      className="tilt silk-hover group relative flex h-full flex-col border border-line bg-bg-card shadow-[var(--shadow-card)] transition-colors hover:border-line-strong"
    >
      <span aria-hidden="true" className="silk pointer-events-none absolute -inset-[5px] z-10" />
      <div className={`relative aspect-[16/10] overflow-hidden border-b border-line ${contain ? 'bg-[#f4f4f4]' : 'bg-bg-elevated'}`}>
        {p.image ? (
          <Img
            src={p.image}
            alt=""
            sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
            className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
              contain ? 'object-contain p-2' : 'object-cover'
            }`}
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
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <span className="min-w-0 font-mono text-micro uppercase leading-relaxed text-ink-faint">
            {p.kind.slice(0, 2).join(' · ')}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-label uppercase text-accent">
            {p.docs?.length ? <FileText size={13} aria-label="Has documents" /> : null}
            {p.page ? 'Full write-up' : 'Case study'}
            <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </a>
  )
}

/* Scope trace for the "next build" card: UART frames for 'M' and 'N'
   (start bit, 8 data bits LSB first, stop bit), drawn twice so it can loop */
const UART_BITS = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1]
const BIT_W = 16
const HI = 28
const LO = 160
const SCOPE_TRACE = (() => {
  let d = `M0 ${HI}`
  for (let period = 0; period < 2; period++) {
    UART_BITS.forEach((b, i) => {
      const x = (period * UART_BITS.length + i) * BIT_W
      const y = b ? HI : LO
      d += ` L${x} ${y} L${x + BIT_W} ${y}`
    })
  }
  return d
})()

function NextBuildCard() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '120px 0px' })
  return (
    <div className="flex h-full flex-col border border-dashed border-line-strong bg-bg-card/40">
      <div
        ref={ref}
        className="relative aspect-[16/10] overflow-hidden border-b border-dashed border-line-strong bg-[#0b0b0a]"
        aria-hidden="true"
      >
        {/* graticule: 8 × 5 divisions */}
        <svg viewBox="0 0 320 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {[40, 80, 120, 160, 200, 240, 280].map((x) => (
            <line key={x} x1={x} x2={x} y1="0" y2="200" className={x === 160 ? 'stroke-[#45443f]' : 'stroke-[#2a2a27]'} vectorEffect="non-scaling-stroke" strokeDasharray={x === 160 ? undefined : '2 4'} />
          ))}
          {[40, 80, 120, 160].map((y) => (
            <line key={y} x1="0" x2="320" y1={y} y2={y} className={y === 120 ? 'stroke-[#45443f]' : 'stroke-[#2a2a27]'} vectorEffect="non-scaling-stroke" strokeDasharray={y === 120 ? undefined : '2 4'} />
          ))}
        </svg>
        <div className={`scope-trace absolute inset-y-0 left-0 w-[200%] ${inView ? '' : '[animation-play-state:paused]'}`}>
          <svg viewBox="0 0 640 200" preserveAspectRatio="none" className="h-full w-full overflow-visible">
            <path d={SCOPE_TRACE} fill="none" className="stroke-[#ff7a50] [filter:drop-shadow(0_0_4px_rgb(255_87_34/0.8))]" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <span className="absolute left-3 top-3 flex items-center gap-2 font-mono text-micro uppercase text-[#ff7a50]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff5722] shadow-[0_0_8px_#ff5722]" />
          Probing
        </span>
        <span className="absolute bottom-2.5 left-3 font-mono text-micro uppercase text-[#ff7a50]/75">CH1 · UART 115200 8N1</span>
        <span className="absolute bottom-2.5 right-3 font-mono text-micro text-[#ff7a50]/75">20 µs/div</span>
      </div>
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <span className="label">
          <span className="text-accent">B{String(projects.length + 1).padStart(2, '0')}</span> · Next build
        </span>
        <h3 className="mt-4 font-display text-[1.6rem] font-semibold uppercase leading-[1.02] text-ink-soft">
          On the bench now
          <span aria-hidden="true" className="ml-1 inline-block h-[0.8em] w-[0.45em] translate-y-[0.06em] animate-blink bg-accent" />
        </h3>
        <p className="mt-2 leading-snug text-ink-faint">The next build is still being probed. Its write-up lands here soon.</p>
        <a
          href={personalInfo.github}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-auto flex items-center gap-1.5 self-start pt-6 font-mono text-label uppercase text-accent"
        >
          Follow on GitHub
          <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      </div>
    </div>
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
              Things I&rsquo;ve <span className="text-accent">built</span>
            </>
          }
          aside={<p className="text-pretty">From my own battery management board to SIL4 railway data — hardware that ships and keeps working.</p>}
        />

        <div className="mb-10 flex flex-wrap gap-2" role="group" aria-label="Filter builds">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setFilter(k)
                track('project_filter', k)
              }}
              aria-pressed={filter === k}
              className={`border px-3 py-2 font-mono text-micro uppercase transition-colors ${
                filter === k
                  ? 'border-btn bg-btn text-btn-ink'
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

        {featured.map((p, i) => (
          <Reveal key={p.slug} className="mb-6">
            <FeaturedProject p={p} lead={i === 0 && filter === 'All'} />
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
            <li>
              <NextBuildCard />
            </li>
          )}
        </ul>
        {visible.length === 0 && <p className="text-ink-faint">No builds with that tag yet.</p>}
      </div>
    </section>
  )
}
