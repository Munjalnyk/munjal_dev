import { AnimatePresence, m } from 'framer-motion'
import { Command, Download, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { personalInfo } from '@/data'
import { useActiveSection, useScrollLock } from '@/lib/hooks'
import { NAV_LINKS, SECTIONS, isMac, onHome, openPalette, scrollToId, sectionHref } from '@/lib/site'
import { setTheme, useTheme } from '@/lib/theme'

const IDS = SECTIONS.map((s) => s.id)

export function ChipLogo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="square">
        {[10, 16, 22].map((v) => (
          <path key={v} d={`M${v} 2v4M${v} 26v4M2 ${v}h4M26 ${v}h4`} />
        ))}
      </g>
      <rect x="7" y="7" width="18" height="18" fill="currentColor" />
      <text
        x="16"
        y="19.6"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        className="fill-bg"
        fontFamily="'Chakra Petch', sans-serif"
      >
        MN
      </text>
    </svg>
  )
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTheme(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={`flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-accent hover:text-accent ${className}`}
    >
      {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const home = onHome()
  const inView = useActiveSection(IDS)
  // project pages belong to "Builds"; a page can name another item, or none, with <body data-nav="">
  const active = home ? inView : (document.body.dataset.nav ?? 'projects')
  useScrollLock(open)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const go = (id: string) => (e: MouseEvent) => {
    // on a project page the links are plain links back to the home page
    if (!home) return
    e.preventDefault()
    setOpen(false)
    // wait a frame so the scroll lock is released before scrolling
    requestAnimationFrame(() => scrollToId(id))
  }

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-btn focus:px-4 focus:py-2 focus:font-mono focus:text-label focus:uppercase focus:text-btn-ink"
      >
        Skip to content
      </a>
      <header
        className={`site-header fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300 ${
          scrolled || open ? 'border-b border-line bg-bg/85 backdrop-blur-xl' : 'border-b border-transparent'
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-page" aria-label="Primary">
          <a
            href={home ? '#top' : '/'}
            onClick={go('top')}
            className="group flex items-center gap-3"
            aria-label={home ? 'Munjal Nayak — back to top' : 'Munjal Nayak — home'}
          >
            <ChipLogo className="h-8 w-8 text-accent transition-transform duration-500 group-hover:rotate-90" />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-[15px] font-semibold uppercase tracking-[0.06em] text-ink">
                Munjal Nayak
              </span>
              <span className="mt-1 font-mono text-micro uppercase text-ink-faint">HW · FW · Systems</span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((id) => {
              const s = SECTIONS.find((x) => x.id === id)!
              const isActive = active === id
              return (
                <li key={id}>
                  <a
                    href={sectionHref(id)}
                    onClick={go(id)}
                    aria-current={isActive ? (home ? 'location' : 'page') : undefined}
                    className={`relative flex items-center gap-2 px-3 py-2 font-mono text-label uppercase transition-colors ${
                      isActive ? 'text-ink' : 'text-ink-faint hover:text-ink'
                    }`}
                  >
                    <span className={`text-micro ${isActive ? 'text-accent' : 'text-ink-faint/70'}`}>{s.n}</span>
                    {s.label}
                    <span
                      className={`absolute inset-x-3 -bottom-px h-px origin-left bg-accent transition-transform duration-300 ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </a>
                </li>
              )
            })}
          </ul>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openPalette}
              className="hidden h-9 items-center gap-2 border border-line px-3 font-mono text-micro uppercase text-ink-faint transition-colors hover:border-accent hover:text-ink md:flex"
              aria-label="Open quick navigation"
            >
              <Command size={12} />
              <span>{isMac() ? '⌘' : 'Ctrl'} K</span>
            </button>
            <ThemeToggle />
            <a href={personalInfo.cvUrl} download className="btn-primary hidden !px-4 !py-2.5 sm:inline-flex">
              <Download size={13} /> CV
            </a>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center border border-line text-ink lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-bg/95 backdrop-blur-xl lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="via-grid absolute inset-0 opacity-40" aria-hidden="true" />
            <ul className="relative flex flex-col px-page py-8">
              {SECTIONS.map((s, i) => (
                <m.li
                  key={s.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.3 }}
                >
                  <a
                    href={sectionHref(s.id)}
                    onClick={go(s.id)}
                    className="flex items-baseline gap-4 border-b border-line py-4 font-display text-3xl font-semibold uppercase text-ink"
                  >
                    <span className="font-mono text-label text-accent">{s.n}</span>
                    {s.label}
                  </a>
                </m.li>
              ))}
            </ul>
            <div className="relative flex flex-wrap gap-3 px-page pb-10">
              <a href={personalInfo.cvUrl} download className="btn-primary">
                <Download size={14} /> Download CV
              </a>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setOpen(false)
                  openPalette()
                }}
              >
                <Command size={14} /> Quick nav
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
