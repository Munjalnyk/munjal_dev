import { ArrowUp } from 'lucide-react'
import { personalInfo } from '@/data'
import { SECTIONS, onHome, scrollToId, sectionHref } from '@/lib/site'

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
                href={sectionHref(s.id)}
                onClick={(e) => {
                  if (!onHome()) return
                  e.preventDefault()
                  scrollToId(s.id)
                }}
                className="font-mono text-label uppercase text-ink-faint transition-colors hover:text-accent"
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

      {/* Outline wordmark: SVG + textLength so it always spans the page exactly */}
      <div className="container-page mt-14">
        <svg aria-hidden="true" viewBox="0 0 1000 118" className="block w-full select-none overflow-visible">
          <text
            x="0"
            y="110"
            textLength="1000"
            lengthAdjust="spacingAndGlyphs"
            className="fill-none stroke-line-strong font-display font-bold"
            style={{ fontSize: 138, strokeWidth: 1 }}
            vectorEffect="non-scaling-stroke"
          >
            MUNJAL NAYAK
          </text>
        </svg>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-5 font-mono text-micro uppercase text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {year} {personalInfo.name} · Designed &amp; built in Sydney ·{' '}
            <a href="/privacy" className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent">
              Privacy
            </a>
          </span>
          <span className="flex items-center gap-3">
            {isTestBuild() && <span className="border border-accent px-1.5 py-0.5 text-accent">Test build</span>}
            Board MN-01 · Rev 2026.12
          </span>
        </div>
      </div>
    </footer>
  )
}
