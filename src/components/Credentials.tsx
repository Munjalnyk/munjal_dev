import { ArrowUpRight, BadgeCheck, BookOpen } from 'lucide-react'
import { certifications, licenses, publications } from '@/data'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

export default function Credentials() {
  return (
    <section id="credentials" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="05"
          kicker="Credentials"
          title={
            <>
              Certified, published, <span className="text-accent">licensed</span>
            </>
          }
          aside={<p className="font-mono text-label uppercase text-ink-faint">{certifications.length} certificates · {publications.length} papers</p>}
        />

        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="label mb-5 flex items-center gap-2 text-ink-soft">
              <BadgeCheck size={14} className="text-accent" /> Certifications
            </h3>
            <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
              {certifications.map((c, i) => {
                const body = (
                  <>
                    <span className="flex items-center justify-between">
                      <span className="font-mono text-micro uppercase text-accent">{c.issuer}</span>
                      <span className="font-mono text-micro text-ink-faint">C{String(i + 1).padStart(2, '0')}</span>
                    </span>
                    <span className="mt-3 block font-medium leading-snug text-ink">{c.name}</span>
                    {c.href ? (
                      <span className="mt-4 inline-flex items-center gap-1 font-mono text-micro uppercase text-ink-faint transition-colors group-hover:text-accent">
                        Verify <ArrowUpRight size={12} />
                      </span>
                    ) : (
                      <span className="mt-4 inline-block font-mono text-micro uppercase text-ink-faint/70">Completed</span>
                    )}
                  </>
                )
                return (
                  <Reveal as="li" key={c.name} delay={(i % 2) * 0.04} className="bg-bg">
                    {c.href ? (
                      <a
                        href={c.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex h-full flex-col p-5 transition-colors hover:bg-bg-card"
                        aria-label={`${c.issuer} — ${c.name} (verify certificate)`}
                      >
                        {body}
                      </a>
                    ) : (
                      <div className="flex h-full flex-col p-5">{body}</div>
                    )}
                  </Reveal>
                )
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-14 lg:col-span-5">
            <div>
              <h3 className="label mb-5 flex items-center gap-2 text-ink-soft">
                <BookOpen size={14} className="text-accent" /> Publications
              </h3>
              <ol className="space-y-4">
                {publications.map((p, i) => (
                  <Reveal as="li" key={p.title} delay={i * 0.05} className="panel p-6">
                    <div className="flex items-center justify-between font-mono text-micro uppercase">
                      <span className="text-accent">[{i + 1}]</span>
                      <span className="text-ink-faint">{p.year}</span>
                    </div>
                    <p className="mt-3 font-display text-lg font-medium leading-snug text-ink">&ldquo;{p.title}&rdquo;</p>
                    <p className="mt-3 font-mono text-micro uppercase text-ink-faint">{p.journal}</p>
                  </Reveal>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="label mb-5 text-ink-soft">Licences &amp; checks</h3>
              <ul className="flex flex-wrap gap-2">
                {licenses.map((l) => (
                  <li key={l} className="flex items-center gap-2 border border-line px-3 py-2 text-sm text-ink-soft">
                    <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal" />
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
