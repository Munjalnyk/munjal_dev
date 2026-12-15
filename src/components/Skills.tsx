import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { skillCategories } from '@/data'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

type Row = { ref: string; skill: string; category: string; code: string }

const ROWS: Row[] = skillCategories.flatMap((c) =>
  c.skills.map((skill, i) => ({
    ref: `${c.code}${String(i + 1).padStart(2, '0')}`,
    skill,
    category: c.category,
    code: c.code,
  })),
)

export default function Skills() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<string | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ROWS.filter(
      (r) =>
        (!group || r.category === group) &&
        (!q || r.skill.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.ref.toLowerCase().includes(q)),
    )
  }, [query, group])

  return (
    <section id="skills" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="04"
          kicker="Bill of materials"
          title={
            <>
              What goes into <span className="text-gold">every build</span>
            </>
          }
          aside={
            <p className="font-mono text-label uppercase text-ink-faint">
              {ROWS.length} line items · {skillCategories.length} groups
            </p>
          }
        />

        <div className="grid gap-10 lg:grid-cols-[17rem_1fr] lg:gap-14">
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
                  className="w-full border border-line bg-bg-card py-3 pl-9 pr-9 font-mono text-label text-ink placeholder:text-ink-faint focus:border-gold focus:outline-none"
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

              <ul className="mt-4 flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-t lg:border-line">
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
                          active
                            ? 'border-gold text-ink lg:border-b-line'
                            : 'border-line text-ink-faint hover:text-ink'
                        }`}
                      >
                        <span className={`w-8 ${active ? 'text-gold' : ''}`}>{code}</span>
                        <span className="flex-1">{cat ?? 'All groups'}</span>
                        <span className="hidden lg:inline">{String(count).padStart(2, '0')}</span>
                        <span
                          aria-hidden="true"
                          className={`hidden h-1.5 w-1.5 lg:block ${active ? 'bg-gold shadow-[0_0_8px_rgb(var(--c-gold))]' : 'bg-line-strong'}`}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="border border-line bg-bg-card">
              <div className="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-line-strong px-4 py-3 font-mono text-micro uppercase text-ink-faint sm:grid-cols-[5rem_1fr_12rem_3rem]">
                <span>Ref</span>
                <span>Description</span>
                <span className="hidden sm:block">Group</span>
                <span className="hidden text-right sm:block">Qty</span>
              </div>
              <ul className="max-h-[38rem] overflow-y-auto">
                {rows.map((r) => (
                  <li
                    key={r.ref}
                    className="group grid grid-cols-[4.5rem_1fr] items-center gap-4 border-b border-line px-4 py-3 transition-colors last:border-b-0 hover:bg-bg-elevated/60 sm:grid-cols-[5rem_1fr_12rem_3rem]"
                  >
                    <span className="font-mono text-label text-gold">{r.ref}</span>
                    <span className="text-[15px] text-ink">{r.skill}</span>
                    <span className="hidden font-mono text-micro uppercase text-ink-faint sm:block">{r.category}</span>
                    <span className="hidden text-right font-mono text-micro text-ink-faint sm:block">1</span>
                  </li>
                ))}
                {rows.length === 0 && (
                  <li className="px-4 py-10 text-center font-mono text-label uppercase text-ink-faint">
                    No matching parts — try another search
                  </li>
                )}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
