import { m } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Download,
  File,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Maximize2,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Img from '@/components/ui/Img'
import { projects } from '@/data'
import { useFigure, useSectionNumber } from './context'

/* ─────────────────────────────────────────────────────────────
   Building blocks for project write-up pages.
   Everything here uses the site's theme tokens, so it works in
   both themes without extra styling.
   ───────────────────────────────────────────────────────────── */

export type Status = 'built' | 'designed' | 'progress' | 'note'

/** Built / designed / in-progress marker. Built work is green, designed work is orange and hollow. */
export function StatusChip({ kind, children, className = '' }: { kind: Status; children: ReactNode; className?: string }) {
  const tone =
    kind === 'built' ? 'border-signal/45 text-signal' : kind === 'note' ? 'border-line-strong text-ink-faint' : 'border-accent/55 text-accent'
  return (
    <span className={`inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-micro uppercase ${tone} ${className}`}>
      {kind === 'built' && <span className="led" aria-hidden="true" />}
      {kind === 'designed' && <span className="h-1.5 w-1.5 shrink-0 rotate-45 border border-current" aria-hidden="true" />}
      {kind === 'progress' && <span className="h-1.5 w-1.5 shrink-0 animate-pulse bg-current" aria-hidden="true" />}
      {kind === 'note' && <span className="h-1.5 w-1.5 shrink-0 bg-current opacity-60" aria-hidden="true" />}
      {children}
    </span>
  )
}

/* ── Hero ─────────────────────────────────────────────────── */

type HeroProps = {
  title: string
  subtitle?: string
  tagline: ReactNode
  badge: ReactNode
  /** Drawing title block under the hero */
  facts: { label: string; value: ReactNode }[]
  media: ReactNode
  children?: ReactNode
}

/** Project hero laid out like a drawing sheet: zone marks on the frame and a title block at the foot. */
export function CaseHero({ title, subtitle, tagline, badge, facts, media, children }: HeroProps) {
  const long = title.length > 18
  return (
    <section id="top" className="relative pt-20 md:pt-24">
      <div className="container-page">
        <div className="relative border-x border-b border-line md:border-t">
          <ZoneMarks />
          <div aria-hidden="true" className="via-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />

          <div className="relative px-5 pb-10 pt-6 sm:px-8 md:pt-10 lg:px-10">
            <nav aria-label="Breadcrumb" className="mb-8 font-mono text-label uppercase text-ink-faint md:mb-12">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <a href="/" className="transition-colors hover:text-accent">
                    Home
                  </a>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <a href="/#projects" className="inline-flex items-center gap-1.5 transition-colors hover:text-accent">
                    <ArrowLeft size={12} /> All builds
                  </a>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-ink-soft">
                  {title}
                </li>
              </ol>
            </nav>

            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
              <div>
                <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                  {badge}
                </m.div>
                <m.h1
                  className={`mt-6 font-display font-semibold uppercase leading-[0.92] tracking-[-0.01em] text-ink text-balance ${
                    long ? 'text-[clamp(2.1rem,5vw,3.9rem)]' : 'text-[clamp(2.6rem,7vw,5.4rem)]'
                  }`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0.3, 1, 0.7, 1] }}
                  transition={{ duration: 0.8, times: [0, 0.2, 0.35, 0.55, 0.7, 1] }}
                >
                  {title}
                </m.h1>
                {subtitle && (
                  <p className="mt-4 font-mono text-label uppercase leading-relaxed text-accent md:text-[0.8rem]">{subtitle}</p>
                )}
                <m.p
                  className="mt-6 max-w-[60ch] text-lg leading-relaxed text-ink-soft text-pretty md:text-xl md:leading-relaxed"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.15 }}
                >
                  {tagline}
                </m.p>
                {children && (
                  <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }}>
                    {children}
                  </m.div>
                )}
              </div>
              <m.div
                initial={{ opacity: 0, y: 24, rotateX: 8 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="[perspective:1400px]"
              >
                {media}
              </m.div>
            </div>
          </div>

          <dl className="relative grid gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-bg px-5 py-4 sm:px-6">
                <dt className="label text-micro">{f.label}</dt>
                <dd className="mt-1.5 text-sm leading-snug text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

/** Zone numbers and letters on the frame edge, like a drawing border. */
function ZoneMarks() {
  const cols = ['1', '2', '3', '4', '5', '6']
  const rows = ['A', 'B', 'C', 'D']
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden font-mono text-[9px] text-ink-faint/80 md:block">
      {cols.map((c, i) => (
        <span key={c}>
          {i > 0 && <span className="absolute top-0 h-2 w-px bg-line-strong" style={{ left: `${(i / cols.length) * 100}%` }} />}
          <span className="absolute -top-[7px] -translate-x-1/2 bg-bg px-1" style={{ left: `${((i + 0.5) / cols.length) * 100}%` }}>
            {c}
          </span>
        </span>
      ))}
      {rows.map((r, i) => (
        <span key={r}>
          {i > 0 && <span className="absolute left-0 h-px w-2 bg-line-strong" style={{ top: `${(i / rows.length) * 100}%` }} />}
          <span className="absolute -left-[5px] -translate-y-1/2 bg-bg py-1" style={{ top: `${((i + 0.5) / rows.length) * 100}%` }}>
            {r}
          </span>
        </span>
      ))}
    </div>
  )
}

/* ── Sections and text ─────────────────────────────────────── */

type SectionProps = {
  id: string
  title: ReactNode
  status?: { kind: Status; label: string }
  lede?: ReactNode
  children: ReactNode
}

export function Section({ id, title, status, lede, children }: SectionProps) {
  const n = useSectionNumber(id)
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-14 first:border-t-0 md:py-20">
      <header className="mb-8 md:mb-10">
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="font-mono text-label text-accent">§ {n}</span>
          <m.span
            aria-hidden="true"
            className="trace-line h-px min-w-[2rem] flex-1 origin-left"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: '0px 0px 80px 0px' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
          {status && <StatusChip kind={status.kind}>{status.label}</StatusChip>}
        </div>
        <h2
          id={`${id}-title`}
          className="font-display text-[clamp(1.8rem,3.4vw,2.7rem)] font-semibold uppercase leading-[1] tracking-[-0.005em] text-ink text-balance"
        >
          {title}
        </h2>
        {lede && <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-ink-soft text-pretty">{lede}</p>}
      </header>
      {children}
    </section>
  )
}

export function SubHead({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <h3
      id={id}
      className={`mb-5 mt-14 flex items-center gap-3 font-display text-[1.15rem] font-semibold uppercase tracking-[0.04em] text-ink first:mt-0 ${className}`}
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 border border-accent" />
      {children}
    </h3>
  )
}

/** Running text. Bold words stand out in the ink colour. */
export function Prose({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`max-w-[68ch] space-y-4 text-[1.0625rem] leading-[1.7] text-ink-soft text-pretty [&_strong]:font-semibold [&_strong]:text-ink ${className}`}
    >
      {children}
    </div>
  )
}

export function Bullets({ items, className = '' }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`max-w-[68ch] space-y-3 text-[1.0625rem] leading-[1.65] text-ink-soft [&_strong]:font-semibold [&_strong]:text-ink ${className}`}>
      {items.map((it, i) => (
        <li key={i} className="relative pl-6 text-pretty">
          <span aria-hidden="true" className="absolute left-0.5 top-[0.66em] h-1.5 w-1.5 rotate-45 bg-accent" />
          {it}
        </li>
      ))}
    </ul>
  )
}

/** Inline technical value: part numbers, file names, register names. */
export function Code({ children }: { children: ReactNode }) {
  return <code className="whitespace-nowrap border border-line bg-bg-subtle px-1.5 py-px font-mono text-[0.82em] text-ink">{children}</code>
}

export function Callout({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <aside
      className={`relative max-w-[68ch] border border-line bg-bg-subtle/70 py-5 pl-6 pr-5 before:absolute before:inset-y-[-1px] before:left-[-1px] before:w-[3px] before:bg-accent ${className}`}
    >
      <p className="label mb-2 text-accent">{label}</p>
      <div className="space-y-3 text-[15px] leading-relaxed text-ink-soft [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>
    </aside>
  )
}

/* ── Tables ────────────────────────────────────────────────── */

/** Horizontal scroller for wide content. Shows a hint and an edge fade while there is more to see. */
export function ScrollX({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState({ overflow: false, start: true, end: true })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () =>
      setState({
        overflow: el.scrollWidth > el.clientWidth + 1,
        start: el.scrollLeft <= 2,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
      })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [])

  return (
    <div>
      {state.overflow && (
        <p className="label mb-2 flex items-center gap-2 text-micro" aria-hidden="true">
          Scroll sideways <ArrowRight size={11} />
        </p>
      )}
      <div className="relative">
        <div
          ref={ref}
          className="overflow-x-auto overscroll-x-contain"
          tabIndex={state.overflow ? 0 : undefined}
          role={state.overflow ? 'region' : undefined}
          aria-label={state.overflow ? label : undefined}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-bg to-transparent transition-opacity ${
            state.overflow && !state.start ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-bg to-transparent transition-opacity ${
            state.overflow && !state.end ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  )
}

type TableProps = {
  caption: string
  columns: string[]
  rows: ReactNode[][]
  /** Below this width the table scrolls sideways instead of squeezing */
  minWidth?: number
  /** Column indexes shown in mono (part numbers, values) */
  mono?: number[]
  /** Column widths, e.g. ['28%', '22%'] */
  widths?: (string | undefined)[]
  className?: string
}

export function DataTable({ caption, columns, rows, minWidth = 560, mono = [], widths, className = '' }: TableProps) {
  return (
    <div className={className}>
      <ScrollX label={caption}>
        <table className="w-full border-collapse text-left text-[15px]" style={{ minWidth }}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line-strong">
              {columns.map((c, i) => (
                <th key={c} scope="col" className="label py-3 pr-6 font-normal" style={widths?.[i] ? { width: widths[i] } : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className="border-b border-line align-top transition-colors hover:bg-bg-subtle/70">
                {r.map((cell, ci) => {
                  const isMono = mono.includes(ci)
                  const tone = isMono ? 'font-mono text-[13px] leading-6 text-accent' : ci === 0 ? 'text-ink' : 'text-ink-soft'
                  return ci === 0 ? (
                    <th key={ci} scope="row" className={`py-3 pr-6 font-normal leading-snug ${tone}`}>
                      {cell}
                    </th>
                  ) : (
                    <td key={ci} className={`py-3 pr-6 leading-snug ${tone}`}>
                      {cell}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollX>
    </div>
  )
}

/** Label / value rows, like the electrical characteristics block of a datasheet. */
export function FactGrid({ items, className = '' }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={`grid gap-px border border-line bg-line sm:grid-cols-2 ${className}`}>
      {items.map((f) => (
        <div key={f.label} className="bg-bg px-4 py-3.5">
          <dt className="label text-micro">{f.label}</dt>
          <dd className="mt-1 text-[15px] leading-snug text-ink [&_strong]:font-semibold">{f.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ── Numbers ───────────────────────────────────────────────── */

/** Small unit text next to a big number */
export function U({ children }: { children: ReactNode }) {
  return <span className="ml-1 font-mono text-[0.36em] font-normal uppercase tracking-[0.06em] text-ink-faint">{children}</span>
}

type Stat = { value: ReactNode; label: ReactNode; note?: ReactNode; /** full row on phones */ wide?: boolean }

/**
 * Row of headline numbers in the dot-matrix face. Any caveat goes in `note`, right under its number.
 * Phones show two per row. `lead`: the first number (or the first `lead` numbers) get a row of their
 * own on phones; without it an odd last number does. `cols`: numbers per row from tablet width up.
 */
export function StatStrip({
  items,
  size = 'lg',
  lead,
  cols,
  className = '',
}: {
  items: Stat[]
  size?: 'lg' | 'md'
  lead?: boolean | number
  cols?: number
  className?: string
}) {
  const leadN = lead === true ? 1 : lead || 0
  const text = size === 'lg' ? 'text-[clamp(1.9rem,3.6vw,3rem)]' : 'text-[clamp(1.7rem,2.8vw,2.4rem)]'
  return (
    <dl
      className={`grid grid-flow-row-dense grid-cols-2 gap-px border border-line bg-line md:grid-flow-row md:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))] ${className}`}
      style={{ '--cols': cols ?? items.length } as CSSProperties}
    >
      {items.map((s, i) => {
        const wide = s.wide || (leadN ? i < leadN : !items.some((x) => x.wide) && i === items.length - 1 && items.length % 2 === 1)
        return (
          <m.div
            key={i}
            className={`flex flex-col bg-bg px-4 py-5 sm:px-5 sm:py-6 ${wide ? 'col-span-2 md:col-span-1' : ''}`}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
          >
            <dt className="order-2 mt-3 font-mono text-micro uppercase leading-snug text-ink-soft">{s.label}</dt>
            <dd className={`order-1 font-dot font-bold leading-[1.05] text-ink ${text}`}>{s.value}</dd>
            {s.note && <dd className="order-3 mt-1.5 text-xs leading-snug text-ink-faint">{s.note}</dd>}
          </m.div>
        )
      })}
    </dl>
  )
}

/* ── Figures ───────────────────────────────────────────────── */

type FigureProps = {
  src: string
  /** White drawing sheet (schematics, plots): shown on paper with a small margin */
  paper?: boolean
  sizes?: string
  /** Override the caption from the page image list */
  caption?: ReactNode
  className?: string
  priority?: boolean
}

/** Numbered figure. Click to open it in the lightbox (full size, with zoom for drawings). */
export function Figure({ src, paper, sizes = '(min-width: 1280px) 900px, (min-width: 1024px) 70vw, 100vw', caption, className = '', priority }: FigureProps) {
  const { n, image, open } = useFigure(src)
  const cap = caption ?? image?.caption
  return (
    <figure className={className}>
      <button
        type="button"
        onClick={open}
        className={`group relative block w-full overflow-hidden border border-line text-left ${paper ? 'bg-white p-2 sm:p-3' : 'bg-bg-subtle'}`}
      >
        <Img
          src={src}
          alt={image?.alt ?? ''}
          sizes={sizes}
          priority={priority}
          className="mx-auto block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.012]"
        />
        <span className="sr-only">(open full size)</span>
        <span
          aria-hidden="true"
          className="absolute right-2 top-2 flex items-center gap-1.5 bg-[#111110]/85 px-2 py-1 font-mono text-micro uppercase text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 size={11} /> Full size
        </span>
      </button>
      {cap && <FigCaption n={n}>{cap}</FigCaption>}
    </figure>
  )
}

function FigCaption({ n, children }: { n: number; children: ReactNode }) {
  return (
    <figcaption className="mt-3 flex gap-3 text-sm leading-snug text-ink-faint">
      <span className="shrink-0 font-mono text-micro uppercase leading-5 text-accent">Fig. {String(n).padStart(2, '0')}</span>
      <span className="text-pretty">{children}</span>
    </figcaption>
  )
}

/** Thumbnail for galleries and figure grids. `ratio="auto"` keeps the image's own shape (for masonry columns). */
export function Thumb({
  src,
  paper,
  ratio = '4 / 3',
  sizes = '(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw',
  caption,
  className = '',
}: {
  src: string
  paper?: boolean
  ratio?: string
  sizes?: string
  caption?: ReactNode
  className?: string
}) {
  const { n, image, open } = useFigure(src)
  const natural = ratio === 'auto'
  return (
    <figure className={`flex flex-col ${natural ? 'break-inside-avoid' : ''} ${className}`}>
      <button
        type="button"
        onClick={open}
        className={`group relative block w-full overflow-hidden border border-line ${paper ? 'bg-white' : 'bg-bg-subtle'}`}
        style={natural ? undefined : { aspectRatio: ratio }}
      >
        <Img
          src={src}
          alt={image?.alt ?? ''}
          sizes={sizes}
          className={
            natural
              ? `block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${paper ? 'p-2' : ''}`
              : `absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${
                  paper ? 'object-contain p-2' : 'object-cover'
                }`
          }
        />
        <span className="sr-only">(open full size)</span>
        <span
          aria-hidden="true"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center bg-[#111110]/85 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 size={12} />
        </span>
      </button>
      <FigCaption n={n}>{caption ?? image?.caption}</FigCaption>
    </figure>
  )
}

/** Clearly marked space for a photo that hasn't been taken yet. */
export function PhotoSlot({ label, note = 'Photo coming soon' }: { label: string; note?: string }) {
  return (
    <figure className="flex flex-col">
      <div className="relative flex aspect-[4/3] flex-col items-center justify-center gap-3 border border-dashed border-line-strong bg-bg-subtle/50 p-6 text-center">
        <span aria-hidden="true" className="absolute left-3 top-3 font-mono text-micro uppercase text-ink-faint">
          Photo slot
        </span>
        <span className="flex h-11 w-11 items-center justify-center border border-line-strong text-ink-faint">
          <Camera size={18} />
        </span>
        <span className="font-display text-base font-semibold uppercase tracking-[0.04em] text-ink-soft">{label}</span>
        <span className="font-mono text-micro uppercase text-accent">{note}</span>
      </div>
    </figure>
  )
}

/* ── Lists ─────────────────────────────────────────────────── */

export function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((s) => (
        <li
          key={s}
          className="flex items-center gap-2 border border-line bg-bg-card px-3 py-2 text-sm leading-snug text-ink-soft transition-colors hover:border-accent hover:text-ink"
        >
          <span aria-hidden="true" className="h-1 w-1 shrink-0 rotate-45 bg-accent" />
          {s}
        </li>
      ))}
    </ul>
  )
}

export function Timeline({ items }: { items: { when: string; what: ReactNode; next?: boolean }[] }) {
  return (
    <ol className="ml-1.5">
      {items.map((it, i) => (
        <li
          key={i}
          className={`relative border-l pb-9 pl-8 last:pb-0 ${
            i === items.length - 1 ? 'border-transparent' : items[i + 1]?.next ? 'border-dashed border-line-strong' : 'border-line-strong'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute -left-[6px] top-1 h-[11px] w-[11px] rotate-45 ${it.next ? 'border border-accent bg-bg' : 'bg-accent'}`}
          />
          <p className="font-mono text-label uppercase text-accent">{it.when}</p>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">{it.what}</p>
        </li>
      ))}
    </ol>
  )
}

export type DownloadFile = { href: string; description: string; size: string }

export function Downloads({ files }: { files: DownloadFile[] }) {
  return (
    <ul className="border-t border-line">
      {files.map((f) => {
        const name = f.href.split('/').pop() ?? f.href
        const ext = (name.split('.').pop() ?? '').toLowerCase()
        const Icon = ext === 'pdf' ? FileText : ext === 'zip' ? FileArchive : ext === 'csv' ? FileSpreadsheet : File
        const isPdf = ext === 'pdf'
        return (
          <li key={f.href} className="border-b border-line">
            <a
              href={f.href}
              {...(isPdf ? { target: '_blank', rel: 'noopener' } : { download: name })}
              className="group grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-2 py-4 transition-colors hover:bg-bg-subtle/70 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:px-3"
            >
              <span className="flex h-10 w-10 items-center justify-center border border-line text-accent transition-colors group-hover:border-accent">
                <Icon size={17} />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[13px] leading-snug text-ink transition-colors [overflow-wrap:anywhere] group-hover:text-accent">
                  {name}
                </span>
                <span className="mt-1 block text-sm leading-snug text-ink-faint">{f.description}</span>
              </span>
              <span className="col-start-2 flex items-center gap-3 font-mono text-micro uppercase text-ink-faint sm:col-start-auto sm:flex-col sm:items-end sm:gap-1">
                <span>
                  {ext} · {f.size}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-soft transition-colors group-hover:text-accent">
                  {isPdf ? (
                    <>
                      Open <ArrowUpRight size={12} />
                    </>
                  ) : (
                    <>
                      Download <Download size={12} />
                    </>
                  )}
                </span>
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/* ── Page end ──────────────────────────────────────────────── */

/** Link to the next project that has its own page. */
export function NextBuild({ slug }: { slug: string }) {
  const withPages = projects.filter((p) => p.page)
  const i = withPages.findIndex((p) => p.slug === slug)
  const next = withPages[(i + 1) % withPages.length]
  if (!next || next.slug === slug) return null
  return (
    <nav aria-label="More builds" className="border-t border-line py-14 md:py-20">
      <a href={next.page} className="silk-hover group grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_200px] md:grid-cols-[minmax(0,1fr)_260px]">
        <div>
          <p className="label flex items-center gap-3">
            Next build <span className="trace-line h-px w-16" aria-hidden="true" />
          </p>
          <p className="mt-4 font-display text-[clamp(1.6rem,3vw,2.4rem)] font-semibold uppercase leading-[1] text-ink transition-colors group-hover:text-accent">
            {next.title}
          </p>
          <p className="mt-3 max-w-[56ch] text-ink-soft">{next.tagline}</p>
          <span className="mt-5 inline-flex items-center gap-2 font-mono text-label uppercase text-accent">
            Read the write-up <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
          </span>
        </div>
        {next.image && (
          <div className="silk relative aspect-[4/3] overflow-hidden p-2">
            <Img
              src={next.image}
              alt=""
              sizes="260px"
              className={`h-full w-full transition-transform duration-700 group-hover:scale-[1.04] ${
                next.imageFit === 'contain' ? 'bg-white object-contain p-1' : 'object-cover'
              }`}
            />
          </div>
        )}
      </a>
      <a href="/#projects" className="btn-ghost mt-10">
        <ArrowLeft size={14} /> All builds
      </a>
    </nav>
  )
}
