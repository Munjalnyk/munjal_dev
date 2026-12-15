type Spec = { label: string; value: string; note?: string }

/** Key numbers as datasheet rows; a caveat (`note`) always travels with its number. */
export default function SpecRows({ specs, className = '' }: { specs: Spec[]; className?: string }) {
  return (
    <dl className={`grid gap-x-8 sm:grid-cols-2 ${className}`}>
      {specs.map((s) => (
        <div key={s.label} className="border-t border-line py-2.5">
          <dt className="font-mono text-micro uppercase text-ink-faint">{s.label}</dt>
          <dd className="mt-1 text-[15px] leading-snug text-ink">
            {s.value}
            {s.note && <span className="mt-0.5 block text-xs leading-snug text-ink-faint">{s.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
