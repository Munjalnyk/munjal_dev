import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { skillCategories } from '@/data'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'
import { track } from '@/lib/analytics'

type Row = { ref: string; skill: string; category: string; code: string }

const ROWS: Row[] = skillCategories.flatMap((c) =>
  c.skills.map((skill, i) => ({
    ref: `${c.code}${String(i + 1).padStart(2, '0')}`,
    skill,
    category: c.category,
    code: c.code,
  })),
)

function Highlight({ text, query }: { text: string; query: string }) {
  const i = query ? text.toLowerCase().indexOf(query) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-accent/25 text-ink">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

export default function Skills() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<string | null>(null)
  const q = query.trim().toLowerCase()

  // what visitors search the skills list for (sent once they stop typing)
  useEffect(() => {
    if (q.length < 2) return
    const t = window.setTimeout(() => track('skills_search', q.slice(0, 60)), 1200)
    return () => window.clearTimeout(t)
  }, [q])

  const groups = useMemo(
    () =>
      skillCategories
        .filter((c) => !group || c.category === group)
        .map((c) => ({
          code: c.code,
          category: c.category,
          rows: ROWS.filter(
            (r) =>
              r.category === c.category &&
              (!q || r.skill.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.ref.toLowerCase().includes(q)),
          ),
        }))
        .filter((c) => c.rows.length > 0),
    [q, group],
  )
  const shown = groups.reduce((n, g) => n + g.rows.length, 0)

  return (
    <section id="skills" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="04"
          kicker="Bill of materials"
          title={
            <>
              What goes into <span className="text-accent">every build</span>
            </>
          }
          aside={
            <p className="font-mono text-label uppercase text-ink-faint">
              {ROWS.length} line items · {skillCategories.length} groups
            </p>
          }
        />

        <div className="grid gap-8 lg:grid-cols-[17.5rem_1fr] lg:gap-10">
          <Reveal>
            <div className="lg:sticky lg:top-28">
              <label className="relative block">
                <span className="sr-only">Search skills</span>
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search parts…"
                  className="w-full border border-line bg-bg-card py-3 pl-9 pr-9 font-mono text-label text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-faint hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>

              <ul className="mt-4 hidden flex-wrap gap-2 md:flex lg:flex-col lg:gap-0 lg:border-t lg:border-line">
                {[null, ...skillCategories.map((c) => c.category)].map((cat) => {
                  const active = group === cat
                  const count = cat ? ROWS.filter((r) => r.category === cat).length : ROWS.length
                  const code = cat ? skillCategories.find((c) => c.category === cat)!.code : 'ALL'
                  return (
                    <li key={cat ?? 'all'}>
                      <button
                        type="button"
                        onClick={() => setGroup(cat)}
                        aria-pressed={active}
                        className={`flex w-full items-center gap-3 border px-3 py-2 text-left font-mono text-micro uppercase transition-colors lg:border-x-0 lg:border-t-0 lg:px-1 lg:py-3 ${
                          active ? 'border-accent text-ink lg:border-b-line' : 'border-line text-ink-faint hover:text-ink'
                        }`}
                      >
                        <span className={`w-8 ${active ? 'text-accent' : ''}`}>{code}</span>
                        <span className="flex-1">{cat ?? 'All groups'}</span>
                        <span className="hidden lg:inline">{String(count).padStart(2, '0')}</span>
                        <span
                          aria-hidden="true"
                          className={`hidden h-1.5 w-1.5 lg:block ${active ? 'bg-accent shadow-[0_0_8px_rgb(var(--c-accent))]' : 'bg-line-strong'}`}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-4 font-mono text-micro uppercase text-ink-faint" aria-live="polite">
                Showing {shown} of {ROWS.length}
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            {groups.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {groups.map((g) => (
                  <div key={g.code} className="border border-line bg-bg-card">
                    <h3 className="flex items-center gap-3 border-b border-line-strong px-4 py-3 font-mono text-micro uppercase">
                      <span className="w-9 text-accent">{g.code}</span>
                      <span className="flex-1 text-ink">{g.category}</span>
                      <span className="text-ink-faint">{String(g.rows.length).padStart(2, '0')} pcs</span>
                    </h3>
                    {/* tags on phones, BOM rows from sm up */}
                    <ul className="flex flex-wrap gap-1.5 p-3 sm:block sm:p-0">
                      {g.rows.map((r) => (
                        <li
                          key={r.ref}
                          className="border border-line px-2 py-1 text-[13px] text-ink transition-colors sm:grid sm:grid-cols-[3.25rem_1fr] sm:items-baseline sm:gap-3 sm:border-0 sm:border-b sm:px-4 sm:py-2.5 sm:text-[15px] sm:last:border-b-0 sm:hover:bg-bg-elevated/60"
                        >
                          <span className="hidden font-mono text-label text-accent sm:inline">{r.ref}</span>
                          <span>
                            <Highlight text={r.skill} query={q} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="border border-dashed border-line-strong px-4 py-12 text-center font-mono text-label uppercase text-ink-faint">
                No matching parts — try another search
              </p>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  )
}
