import { Check, Copy } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { toast } from '@/components/ui/Toast'
import { track } from '@/lib/analytics'

type Lang = 'matlab' | 'c'

/* Small highlighter: enough for short snippets, no library needed.
   Groups: 1 comment · 2 string · 3 keyword · 4 number · 5 function call */
const RULES: Record<Lang, RegExp> = {
  matlab:
    /(%.*$)|((?<![\w)\]}.'])'(?:[^'\n]|'')*'|"(?:[^"\n]|"")*")|(\b(?:function|end|for|while|if|elseif|else|return|break|continue|switch|case|otherwise|try|catch|global|persistent)\b)|(\b\d+(?:\.\d+)?(?:e[-+]?\d+)?i?\b|\B\.\d+\b)|(\b[A-Za-z_]\w*(?=\())/gim,
  c: /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)')|(#\s*\w+|\b(?:if|else|for|while|do|return|break|continue|switch|case|default|static|const|volatile|void|int|char|float|double|unsigned|signed|struct|typedef|enum|bool|true|false|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t)\b)|(\b0x[\da-f]+u?l?\b|\b\d+(?:\.\d+)?(?:e[-+]?\d+)?[ufl]*\b)|(\b[A-Za-z_]\w*(?=\())/gim,
}

const TONE = ['', 'text-ink-faint italic', 'text-signal', 'text-accent', 'text-viz-2', 'text-ink']

function highlight(line: string, lang: Lang): ReactNode[] {
  const out: ReactNode[] = []
  const re = new RegExp(RULES[lang].source, RULES[lang].flags)
  let last = 0
  for (const match of line.matchAll(re)) {
    const i = match.index ?? 0
    if (i > last) out.push(line.slice(last, i))
    const group = match.findIndex((g, gi) => gi > 0 && g !== undefined)
    out.push(
      <span key={i} className={TONE[group]}>
        {match[0]}
      </span>,
    )
    last = i + match[0].length
  }
  if (last < line.length) out.push(line.slice(last))
  return out
}

type Props = {
  code: string
  lang?: Lang
  /** File name or a short label shown in the header */
  title?: string
  className?: string
}

/** Code listing with line numbers, light syntax colouring and a copy button. */
export default function CodeBlock({ code, lang = 'matlab', title, className = '' }: Props) {
  const text = code.replace(/^\n+|\s+$/g, '')
  const lines = useMemo(() => text.split('\n').map((l) => highlight(l, lang)), [text, lang])
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      track('code_copy', title ?? lang)
      setCopied(true)
      toast('Code copied')
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast('Copy failed — select the code instead')
    }
  }

  return (
    <div className={`overflow-hidden border border-line bg-bg-subtle ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-bg-card px-4 py-2">
        <span className="flex min-w-0 items-center gap-3 font-mono text-micro uppercase text-ink-faint">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 rotate-45 bg-accent" />
            <span className="h-1.5 w-1.5 rotate-45 border border-line-strong" />
          </span>
          <span className="truncate text-ink-soft">{title ?? lang}</span>
          {title && <span className="hidden sm:inline">· {lang === 'c' ? 'C' : 'MATLAB'}</span>}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 border border-line px-2 py-1 font-mono text-micro uppercase text-ink-faint transition-colors hover:border-accent hover:text-accent"
          aria-label="Copy code"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto py-4 font-mono text-[12.5px] leading-[1.75] text-ink-soft" tabIndex={0} aria-label={title ? `Code: ${title}` : 'Code'}>
        <code className="grid min-w-max grid-cols-[auto_1fr]">
          {lines.map((l, i) => (
            <span key={i} className="contents">
              <span aria-hidden="true" className="select-none pl-4 pr-4 text-right text-ink-faint/50 tabular">
                {i + 1}
              </span>
              <span className="pr-6">{l.length ? l : ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
