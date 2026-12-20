import { m, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowDown, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { personalInfo } from '@/data'
import { useMediaQuery, usePrefersReducedMotion, useZonedTime } from '@/lib/hooks'
import { scrollToId } from '@/lib/site'
import PcbBoard from './PcbBoard'

const GLYPHS = '01<>/\\#=+*'

/** Dot-matrix readout that scrambles into each role in turn. */
function RoleDisplay({ roles }: { roles: string[] }) {
  const reduced = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [text, setText] = useState(roles[0].toUpperCase())

  useEffect(() => {
    const id = window.setInterval(() => setIndex((v) => (v + 1) % roles.length), 3200)
    return () => window.clearInterval(id)
  }, [roles.length])

  useEffect(() => {
    const target = roles[index].toUpperCase()
    if (reduced) {
      setText(target)
      return
    }
    let frame = 0
    let raf = 0
    const total = 20
    const tick = () => {
      frame += 1
      const p = frame / total
      setText(
        target
          .split('')
          .map((ch, k) => (ch === ' ' || k / target.length < p ? ch : GLYPHS[(k * 7 + frame * 3) % GLYPHS.length]))
          .join(''),
      )
      if (frame < total) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [index, reduced, roles])

  const longest = Math.max(...roles.map((r) => r.length))

  return (
    <div className="inline-flex max-w-full items-center gap-3 border border-[#2c2c29] bg-[#0b0b0a] px-3 py-2.5 shadow-[inset_0_0_24px_rgb(0_0_0/0.7)] sm:px-4">
      <span className="led led-accent animate-pulse" aria-hidden="true" />
      <span
        aria-hidden="true"
        className="overflow-hidden whitespace-nowrap font-dot text-[15px] font-bold tracking-[0.06em] text-[#ff7a50] [text-shadow:0_0_12px_rgb(255_87_34/0.65)] sm:text-[17px]"
        style={{ minWidth: `min(${longest}ch, 70vw)` }}
      >
        {text}
      </span>
      <span className="sr-only">{roles.join(', ')}</span>
    </div>
  )
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduced = usePrefersReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const desktopRef = useRef(isDesktop)
  desktopRef.current = isDesktop

  const pinned = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const free = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const raw = useTransform([pinned.scrollYProgress, free.scrollYProgress], ([a, b]: number[]) =>
    desktopRef.current ? a : Math.min(1, b * 1.7),
  )
  const progress = useSpring(raw, { stiffness: 110, damping: 26, mass: 0.5 })
  const cueOpacity = useTransform(progress, [0, 0.12], [1, 0])

  const time = useZonedTime('Australia/Sydney')
  const [tz] = useState(() => {
    try {
      return (
        new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', timeZoneName: 'short' })
          .formatToParts(new Date())
          .find((p) => p.type === 'timeZoneName')?.value ?? 'AET'
      )
    } catch {
      return 'AET'
    }
  })

  return (
    // the extra height pins the hero while the board explodes; with reduced motion the board stays still, so no pin
    <section id="top" ref={ref} className={`relative ${reduced ? '' : 'lg:h-[195vh]'}`} aria-label="Introduction">
      <div className="relative overflow-hidden lg:sticky lg:top-0 lg:h-screen lg:min-h-[660px]">
        {/* backdrop */}
        <div
          aria-hidden="true"
          className="via-grid absolute inset-0 opacity-80 [mask-image:radial-gradient(ellipse_70%_60%_at_68%_48%,#000_20%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-[12%] top-[8%] h-[80vh] w-[80vh] rounded-full bg-[radial-gradient(closest-side,rgb(var(--c-accent)/0.13),transparent)]"
        />

        <div className="relative mx-auto grid h-full max-w-page grid-cols-1 gap-6 px-page pb-8 pt-24 sm:pt-28 lg:grid-cols-12 lg:gap-8 lg:pb-10">
          {/* copy */}
          <div className="relative z-10 flex flex-col justify-center lg:col-span-5">
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-label uppercase text-ink-faint"
            >
              <span className="flex items-center gap-2 text-signal">
                <span className="led animate-pulse" aria-hidden="true" />
                {personalInfo.status}
              </span>
              <span className="tabular">
                Sydney <span className="text-ink-soft">{time}</span> {tz}
              </span>
            </m.div>

            <p className="label mb-4 text-accent">{personalInfo.title}</p>

            <h1 className="font-display text-[clamp(3.4rem,10vw,7.6rem)] font-bold uppercase leading-[0.86] tracking-[-0.02em] text-ink lg:text-[clamp(4rem,7.4vw,7.6rem)]">
              {['Munjal', 'Nayak'].map((word, i) => (
                <span key={word} className="block overflow-hidden pb-[0.04em]">
                  <m.span
                    className="block"
                    initial={{ y: '105%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.9, delay: 0.15 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {word}
                    {i === 1 && <span className="text-accent">.</span>}
                  </m.span>
                </span>
              ))}
            </h1>

            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="mt-7"
            >
              <RoleDisplay roles={personalInfo.roles} />
            </m.div>

            {/* largest text block above the fold: starts partly visible so it paints (and counts for LCP) right away */}
            <m.p
              initial={{ opacity: 0.35, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-soft text-pretty"
            >
              {personalInfo.bioShort}
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.65 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId('projects')
                }}
                className="btn-primary group"
              >
                See the builds
                <ArrowDown size={14} className="transition-transform group-hover:translate-y-0.5" />
              </a>
              <a href={personalInfo.cvUrl} download className="btn-ghost">
                <Download size={14} /> Download CV
              </a>
            </m.div>

            <m.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="mt-10 grid max-w-md grid-cols-3 border-t border-line"
            >
              {personalInfo.stats.map((s, i) => (
                <div key={s.label} className={`pt-4 ${i ? 'border-l border-line pl-4' : ''}`}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-dot text-4xl font-bold leading-none text-ink">{s.value}</dd>
                  <dd className="mt-2 font-mono text-micro uppercase text-ink-faint">{s.label}</dd>
                </div>
              ))}
            </m.dl>
          </div>

          {/* board */}
          <div className="relative h-[340px] sm:h-[460px] lg:col-span-7 lg:h-auto">
            <PcbBoard progress={progress} />
          </div>
        </div>

        {!reduced && (
          <m.button
            type="button"
            style={{ opacity: cueOpacity }}
            onClick={() => window.scrollBy({ top: window.innerHeight * 0.7, behavior: 'smooth' })}
            className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-micro uppercase text-ink-faint lg:flex"
          >
            Scroll to explode the board
            <span className="relative block h-8 w-px overflow-hidden bg-line-strong">
              <span className="absolute inset-x-0 top-0 h-3 animate-[scroll-cue_1.6s_ease-in-out_infinite] bg-accent" />
            </span>
          </m.button>
        )}
      </div>
    </section>
  )
}
