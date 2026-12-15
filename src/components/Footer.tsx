import { ArrowUp } from 'lucide-react'
import { personalInfo } from '@/data'
import { SECTIONS, scrollToId } from '@/lib/site'

const isTestBuild = () => typeof window !== 'undefined' && window.location.hostname.startsWith('test.')

export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="relative overflow-hidden border-t border-line pt-16">
      <div className="container-page">
        <div className="grid gap-10 md:grid-cols-[1fr_auto]">
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-4">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId(s.id)
                }}
                className="font-mono text-label uppercase text-ink-faint transition-colors hover:text-gold"
              >
                <span className="mr-2 text-ink-faint/60">{s.n}</span>
                {s.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => scrollToId('top')}
            className="btn-ghost self-start"
          >
            Back to top <ArrowUp size={14} />
          </button>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="mt-16 select-none whitespace-nowrap text-center font-display text-[17.5vw] font-bold uppercase leading-[0.78] tracking-[-0.03em] text-transparent [-webkit-text-stroke:1px_rgb(var(--c-line-strong))]"
      >
        Munjal Nayak
      </p>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-5 font-mono text-micro uppercase text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {year} {personalInfo.name} · Designed &amp; built in Sydney
          </span>
          <span className="flex items-center gap-3">
            {isTestBuild() && <span className="border border-gold px-1.5 py-0.5 text-gold">Test build</span>}
            Board MN-01 · Rev 2026.12
          </span>
        </div>
      </div>
    </footer>
  )
}
