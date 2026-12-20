import { AnimatePresence, LazyMotion, domAnimation, m, useScroll, useSpring } from 'framer-motion'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import Footer from '@/components/Footer'
import Navbar from '@/components/Navbar'
import Toaster from '@/components/ui/Toast'
import { useActiveSection } from '@/lib/hooks'
import { PALETTE_EVENT, scrollToId } from '@/lib/site'
import { CaseContext, type CaseImage, type TocItem } from './context'

const CommandPalette = lazy(() => import('@/components/CommandPalette'))
const Lightbox = lazy(() => import('@/components/Lightbox'))

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

type Props = {
  /** Sections in reading order; their position gives the section numbers */
  toc: TocItem[]
  /** Every image on the page, in reading order; their position gives the figure numbers */
  images: CaseImage[]
  /** Short project name for the contents rail */
  name: string
  hero: ReactNode
  /** Full-width band straight under the hero, e.g. the headline numbers */
  intro?: ReactNode
  /** Link at the foot of the contents rail (default: back to all builds) */
  back?: { href: string; label: string }
  children: ReactNode
}

/**
 * Frame for a project write-up page: site navbar and footer, a reading
 * progress bar, a sticky contents rail (a section bar on phones), the
 * command palette and one lightbox shared by every figure on the page.
 */
export default function CaseShell({ toc, images, name, hero, intro, back, children }: Props) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [boxIndex, setBoxIndex] = useState<number | null>(null)
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const closeBox = useCallback(() => setBoxIndex(null), [])

  const ctx = useMemo(
    () => ({
      toc,
      images,
      openImage: (src: string) => {
        const i = images.findIndex((x) => x.src === src)
        if (i >= 0) setBoxIndex(i)
      },
    }),
    [toc, images],
  )
  const pageItems = useMemo(() => toc.map((t, i) => ({ id: t.id, label: t.label, hint: String(i + 1).padStart(2, '0') })), [toc])

  /* ── quick navigation (⌘K / Ctrl K / "/") ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      } else if (e.key === '/' && !isTyping(e.target)) {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    const onOpen = () => setPaletteOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(PALETTE_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(PALETTE_EVENT, onOpen)
    }
  }, [])

  /* ── arriving at /projects/<slug>#section: the content is rendered by JS, so scroll there ourselves ── */
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const go = () => document.getElementById(id)?.scrollIntoView({ block: 'start' })
    const raf = requestAnimationFrame(go)
    // web fonts can shift the layout a little; settle on the target once they are in
    document.fonts?.ready.then(() => requestAnimationFrame(go))
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <LazyMotion features={domAnimation} strict>
      <ReadingProgress />
      <Navbar />
      <CaseContext.Provider value={ctx}>
        <main id="main">
          {hero}
          {intro && <div className="container-page">{intro}</div>}
          <div className="container-page lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
            <ContentsRail toc={toc} name={name} back={back} />
            <div className="min-w-0">{children}</div>
          </div>
        </main>
      </CaseContext.Provider>
      <Footer />

      <AnimatePresence>
        {boxIndex !== null && (
          <Suspense key="lightbox" fallback={null}>
            <Lightbox items={images} index={boxIndex} onIndex={setBoxIndex} onClose={closeBox} />
          </Suspense>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {paletteOpen && (
          <Suspense key="palette" fallback={null}>
            <CommandPalette onClose={closePalette} pageItems={pageItems} />
          </Suspense>
        )}
      </AnimatePresence>
      <Toaster />
    </LazyMotion>
  )
}

function ReadingProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.3 })
  return (
    <m.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-accent"
      style={{ scaleX }}
    />
  )
}

/** Desktop: sticky numbered contents. Phones: a bar under the navbar with the current section. */
function ContentsRail({ toc, name, back = { href: '/#projects', label: 'All builds' } }: { toc: TocItem[]; name: string; back?: { href: string; label: string } }) {
  const ids = useMemo(() => toc.map((t) => t.id), [toc])
  const active = useActiveSection(ids)
  // keep the last section we were in, so the bar doesn't flicker between sections
  const last = useRef('')
  if (active) last.current = active
  const current = active || last.current
  const index = toc.findIndex((t) => t.id === current)

  const [showBar, setShowBar] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const first = document.getElementById(toc[0]?.id ?? '')
      setShowBar(!!first && first.getBoundingClientRect().top < 120)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [toc])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const jump = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    history.replaceState(null, '', `#${id}`)
    scrollToId(id)
  }

  const n = (i: number) => String(i + 1).padStart(2, '0')

  return (
    <>
      {/* desktop rail */}
      <nav aria-label="On this page" className="hidden lg:block">
        <div className="sticky top-24 py-14 md:py-20">
          <p className="label mb-4 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rotate-45 bg-accent" aria-hidden="true" />
            Contents
          </p>
          <ol className="border-l border-line">
            {toc.map((t, i) => {
              const on = t.id === current
              return (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    onClick={jump(t.id)}
                    aria-current={on ? 'location' : undefined}
                    className={`group relative -ml-px flex gap-3 border-l py-1.5 pl-4 text-[13px] leading-snug transition-colors ${
                      on ? 'border-accent text-ink' : 'border-transparent text-ink-faint hover:text-ink'
                    }`}
                  >
                    <span className={`font-mono text-micro leading-5 ${on ? 'text-accent' : 'text-ink-faint/70'}`}>{n(i)}</span>
                    <span>{t.label}</span>
                  </a>
                </li>
              )
            })}
          </ol>
          <div className="mt-8 border border-line font-mono text-micro uppercase text-ink-faint">
            <div className="flex justify-between border-b border-line px-3 py-2">
              <span>Doc</span>
              <span className="text-ink-soft">{name}</span>
            </div>
            <div className="flex justify-between px-3 py-2">
              <span>Sheet</span>
              <span className="tabular text-ink-soft">
                <span className="text-accent">{index < 0 ? '—' : n(index)}</span> / {n(toc.length - 1)}
              </span>
            </div>
          </div>
          <a href={back.href} className="mt-6 inline-flex items-center gap-2 font-mono text-label uppercase text-ink-faint transition-colors hover:text-accent">
            <ArrowLeft size={13} /> {back.label}
          </a>
        </div>
      </nav>

      {/* phone / tablet section bar */}
      <div
        className={`fixed inset-x-0 top-16 z-40 border-b border-line bg-bg/90 backdrop-blur-xl transition-[transform,opacity] duration-300 lg:hidden ${
          showBar ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="case-toc"
          className="flex h-11 w-full items-center gap-3 px-page text-left"
        >
          <span className="font-mono text-label text-accent">{index < 0 ? '00' : n(index)}</span>
          <span className="flex-1 truncate text-sm text-ink">{index < 0 ? 'Contents' : toc[index].label}</span>
          <span className="font-mono text-micro text-ink-faint">/ {n(toc.length - 1)}</span>
          <ChevronDown size={15} className={`text-ink-faint transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {open && (
            <m.ol
              id="case-toc"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="max-h-[60vh] overflow-y-auto border-t border-line px-page"
            >
              {toc.map((t, i) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    onClick={jump(t.id)}
                    className={`flex gap-4 border-b border-line py-3 text-sm last:border-0 ${t.id === current ? 'text-ink' : 'text-ink-soft'}`}
                  >
                    <span className="font-mono text-label text-accent">{n(i)}</span>
                    {t.label}
                  </a>
                </li>
              ))}
            </m.ol>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
