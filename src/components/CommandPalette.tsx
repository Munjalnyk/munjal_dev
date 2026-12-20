import { m } from 'framer-motion'
import {
  ArrowUpRight,
  Copy,
  CornerDownLeft,
  Download,
  FolderOpen,
  Github,
  Hash,
  Linkedin,
  Mail,
  Moon,
  Search,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { personalInfo, projects } from '@/data'
import { copyEmail, downloadVCard } from '@/lib/contact'
import { useScrollLock } from '@/lib/hooks'
import { SECTIONS, goToProject, scrollToId } from '@/lib/site'
import { setTheme } from '@/lib/theme'
import { track } from '@/lib/analytics'

type Item = { id: string; group: string; label: string; hint?: string; icon: LucideIcon; run: () => void; keywords?: string }

/** Sections of the current project page, listed first in the palette. */
export type PageItem = { id: string; label: string; hint?: string }

function buildItems(close: () => void, pageItems: PageItem[]): Item[] {
  const after = (fn: () => void) => () => {
    close()
    requestAnimationFrame(fn)
  }
  const external = (url: string) => () => window.open(url, '_blank', 'noopener,noreferrer')
  return [
    ...pageItems.map((s) => ({
      id: `o-${s.id}`,
      group: 'On this page',
      label: s.label,
      hint: s.hint,
      icon: Hash,
      run: after(() => scrollToId(s.id)),
    })),
    ...SECTIONS.map((s) => ({
      id: `s-${s.id}`,
      group: 'Go to',
      label: s.label,
      hint: s.n,
      icon: Hash,
      run: after(() => scrollToId(s.id)),
    })),
    ...projects.map((p) => ({
      id: `p-${p.slug}`,
      group: 'Builds',
      label: p.title,
      hint: p.year,
      icon: FolderOpen,
      keywords: `${p.kind.join(' ')} ${p.stack?.join(' ') ?? ''}`,
      run: after(() => goToProject(p)),
    })),
    {
      id: 'a-theme',
      group: 'Actions',
      label: 'Toggle light / dark theme',
      icon: Moon,
      run: after(() => setTheme(document.documentElement.classList.contains('light') ? 'dark' : 'light')),
    },
    { id: 'a-copy', group: 'Actions', label: 'Copy email address', hint: personalInfo.email, icon: Copy, run: after(copyEmail) },
    { id: 'a-mail', group: 'Actions', label: 'Write an email', icon: Mail, run: after(() => (window.location.href = `mailto:${personalInfo.email}`)) },
    {
      id: 'a-cv',
      group: 'Actions',
      label: 'Download CV (PDF)',
      icon: Download,
      run: after(() => {
        const a = document.createElement('a')
        a.href = personalInfo.cvUrl
        a.download = ''
        a.click()
      }),
    },
    { id: 'a-vcf', group: 'Actions', label: 'Save contact card', icon: UserPlus, run: after(downloadVCard) },
    { id: 'l-li', group: 'Links', label: 'LinkedIn', icon: Linkedin, run: after(external(personalInfo.linkedin)) },
    { id: 'l-gh', group: 'Links', label: 'GitHub', icon: Github, run: after(external(personalInfo.github)) },
  ]
}

function score(item: Item, q: string) {
  if (!q) return 1
  const label = item.label.toLowerCase()
  const hay = `${label} ${item.group} ${item.keywords ?? ''}`.toLowerCase()
  if (label.startsWith(q)) return 4
  if (label.includes(q)) return 3
  if (q.split(/\s+/).every((w) => hay.includes(w))) return 2
  // acronym match on word initials, e.g. "ism" → IoT Smart Panel…
  const initials = label
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
  let i = 0
  for (const ch of initials) if (ch === q[i]) i++
  return i === q.length ? 1 : 0
}

const NO_PAGE_ITEMS: PageItem[] = []

export default function CommandPalette({ onClose, pageItems = NO_PAGE_ITEMS }: { onClose: () => void; pageItems?: PageItem[] }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  useScrollLock(true)

  const items = useMemo(() => buildItems(onClose, pageItems), [onClose, pageItems])
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .map((it, i) => ({ it, s: score(it, q), i }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((r) => r.it)
  }, [items, query])

  useEffect(() => setActive(0), [query])
  useEffect(() => track('palette_open'), [])
  const runItem = (it: (typeof items)[number]) => {
    track('palette_command', it.label, undefined, query.trim() ? { q: query.trim().slice(0, 60) } : undefined)
    it.run()
  }
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    return () => before?.focus?.({ preventScroll: true })
  }, [])
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(results.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (results[active]) runItem(results[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  let lastGroup = ''

  return (
    <m.div
      className="fixed inset-0 z-[130] flex items-start justify-center bg-[#0b0b0a]/60 px-4 pt-[12vh] backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
    >
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label="Quick navigation"
        className="w-full max-w-xl border border-line-strong bg-bg shadow-2xl"
        initial={{ y: -12, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: -8, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={16} className="text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a section, build or action…"
            className="h-14 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `pi-${results[active].id}` : undefined}
          />
          <kbd className="border border-line px-1.5 py-0.5 font-mono text-micro text-ink-faint">Esc</kbd>
        </div>

        <ul ref={listRef} id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto py-2">
          {results.map((it, i) => {
            const header = it.group !== lastGroup
            lastGroup = it.group
            const Icon = it.icon
            return (
              <li key={it.id} role="presentation">
                {header && <p className="label px-4 pb-1 pt-3 text-micro">{it.group}</p>}
                <button
                  id={`pi-${it.id}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => runItem(it)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                    i === active ? 'bg-bg-elevated text-ink' : 'text-ink-soft'
                  }`}
                >
                  <Icon size={15} className={i === active ? 'text-accent' : 'text-ink-faint'} />
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.hint && <span className="font-mono text-micro uppercase text-ink-faint">{it.hint}</span>}
                  {i === active &&
                    (it.group === 'Links' ? (
                      <ArrowUpRight size={14} className="text-accent" />
                    ) : (
                      <CornerDownLeft size={14} className="text-accent" />
                    ))}
                </button>
              </li>
            )
          })}
          {results.length === 0 && <li className="px-4 py-8 text-center text-ink-faint">No results for “{query}”</li>}
        </ul>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 font-mono text-micro uppercase text-ink-faint">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span className="ml-auto">munjal.dev</span>
        </div>
      </m.div>
    </m.div>
  )
}
