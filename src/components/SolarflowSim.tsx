import { CarFront, Flame, Pause, Play, RotateCcw, Utensils, WashingMachine } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useInView } from 'framer-motion'
import { usePrefersReducedMotion } from '@/lib/hooks'

/* ──────────────────────────────────────────────────────────────
   Toy model of the Solar Flow idea: move big household loads into
   rooftop-solar surplus. A made-up sunny day and a simple start rule
   (start when the surplus covers most of the appliance, or at a
   deadline). It is NOT the device firmware, and nothing it shows is
   a measured result — so it deliberately shows no totals or savings.
   ────────────────────────────────────────────────────────────── */

const STEP = 0.25 // hours per simulation step
const N = 96 // steps per day
const MAX_KW = 8

type Id = 'WASH' | 'DISH' | 'HEAT' | 'EV'
type Appliance = { id: Id; name: string; watts: number; hours: number; fixed: number; earliest: number; deadline: number }

const APPLIANCES: Appliance[] = [
  { id: 'EV', name: 'EV charger', watts: 3600, hours: 3, fixed: 18, earliest: 9, deadline: 15.5 },
  { id: 'HEAT', name: 'Water heater', watts: 2400, hours: 2.5, fixed: 21.5, earliest: 9, deadline: 16 },
  { id: 'DISH', name: 'Dishwasher', watts: 1200, hours: 1.5, fixed: 20, earliest: 8, deadline: 17 },
  { id: 'WASH', name: 'Washer', watts: 500, hours: 2, fixed: 18.5, earliest: 8, deadline: 16.5 },
]
const ICONS = { WASH: WashingMachine, DISH: Utensils, HEAT: Flame, EV: CarFront }
const TILE_ORDER: Id[] = ['WASH', 'DISH', 'HEAT', 'EV']

const gauss = (t: number, mu: number, s: number) => Math.exp(-((t - mu) ** 2) / (2 * s * s))

function pvAt(t: number) {
  const x = Math.sin((Math.PI * (t - 6)) / 13.5)
  if (x <= 0) return 0
  const clouds = 1 - 0.22 * gauss(t, 13.6, 0.35) - 0.12 * gauss(t, 10.2, 0.25)
  return 5200 * x ** 1.3 * clouds
}
const baseAt = (t: number) => 300 + 650 * gauss(t, 7.25, 0.9) + 1100 * gauss(t, 19, 1.6) + 160 * gauss(t, 12.5, 1.4)

type Day = {
  pv: number[]
  load: number[]
  on: Record<Id, boolean[]>
}

function simulate(mode: 'smart' | 'fixed', enabled: Record<Id, boolean>): Day {
  const pv: number[] = []
  const load: number[] = []
  const on = { WASH: [], DISH: [], HEAT: [], EV: [] } as Record<Id, boolean[]>
  const remaining = Object.fromEntries(APPLIANCES.map((a) => [a.id, a.hours / STEP])) as Record<Id, number>
  const started = { WASH: false, DISH: false, HEAT: false, EV: false } as Record<Id, boolean>

  for (let k = 0; k < N; k++) {
    const t = k * STEP + STEP / 2
    const p = pvAt(t)
    const base = baseAt(t)
    let running = 0
    // appliances already running keep going until done
    for (const a of APPLIANCES) if (started[a.id] && remaining[a.id] > 0) running += a.watts
    for (const a of APPLIANCES) {
      if (!enabled[a.id] || started[a.id]) continue
      let start = false
      if (mode === 'fixed') start = t >= a.fixed
      else {
        const surplus = p - base - running
        start = (t >= a.earliest && surplus >= a.watts * 0.7) || t >= a.deadline
      }
      if (start) {
        started[a.id] = true
        running += a.watts
      }
    }
    let total = base
    for (const a of APPLIANCES) {
      const isOn = started[a.id] && remaining[a.id] > 0
      on[a.id].push(isOn)
      if (isOn) {
        total += a.watts
        remaining[a.id] -= 1
      }
    }
    pv.push(p)
    load.push(total)
  }
  return { pv, load, on }
}

const fmtW = (w: number) => `${Math.round(w)}`
const fmtHour = (t: number) => {
  const h = Math.floor(t) % 24
  const m = Math.floor((t - Math.floor(t)) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/* chart geometry */
const CW = 600
const CH = 170
const xOf = (k: number) => (k / N) * CW
const yOf = (w: number) => CH - (w / (MAX_KW * 1000)) * CH

export default function SolarflowSim() {
  const reduced = usePrefersReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { margin: '0px 0px -15% 0px' })

  const [mode, setMode] = useState<'smart' | 'fixed'>('smart')
  const [enabled, setEnabled] = useState<Record<Id, boolean>>({ WASH: true, DISH: true, HEAT: true, EV: true })
  const [t, setT] = useState(12.25)
  const [playing, setPlaying] = useState(!reduced)

  const day = useMemo(() => simulate(mode, enabled), [mode, enabled])

  /* autoplay: one simulated day every ~22 s */
  useEffect(() => {
    if (!playing || !inView || reduced) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      setT((v) => (v + dt * 1.1) % 24)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, inView, reduced])

  const k = Math.min(N - 1, Math.floor(t / STEP))
  const pv = day.pv[k]
  const load = day.load[k]
  const net = pv - load

  /* chart paths */
  const pvPath = useMemo(() => {
    let d = `M0 ${CH}`
    day.pv.forEach((w, i) => (d += ` L${xOf(i + 0.5).toFixed(1)} ${yOf(w).toFixed(1)}`))
    return d + ` L${CW} ${CH} Z`
  }, [day])
  const loadPath = useMemo(() => {
    let d = ''
    day.load.forEach((w, i) => {
      const y = yOf(w).toFixed(1)
      d += `${i ? ' L' : 'M'}${xOf(i).toFixed(1)} ${y} L${xOf(i + 1).toFixed(1)} ${y}`
    })
    return d
  }, [day])
  const importPath = useMemo(() => {
    // area where load exceeds PV (grid import)
    let d = ''
    day.load.forEach((w, i) => {
      const gap = w - day.pv[i]
      if (gap <= 0) return
      const x0 = xOf(i).toFixed(1)
      const x1 = xOf(i + 1).toFixed(1)
      d += `M${x0} ${yOf(day.pv[i]).toFixed(1)} H${x1} V${yOf(w).toFixed(1)} H${x0} Z `
    })
    return d
  }, [day])

  const scrub = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.min(Math.max(0, e.clientX - r.left), r.width)
    setT((x / r.width) * 24)
  }

  return (
    <div ref={rootRef} className="grid gap-6 lg:grid-cols-[minmax(0,300px)_1fr]">
      {/* device screen */}
      <div className="flex flex-col border border-[#21402f] bg-[#050c09] p-4 font-mono text-[11px] uppercase text-[#cfe9db] shadow-[inset_0_0_40px_rgb(0_0_0/0.7)]">
        <div className="flex items-center justify-between border-b border-[#1d3428] pb-2 text-[10px] tracking-[0.12em]">
          <span>
            Solar Flow <span className="text-[#8dffbf]">(toy)</span>
          </span>
          <span className="font-dot text-sm font-bold text-[#f0cc80]">{fmtHour(t)}</span>
        </div>
        <dl className="mt-3 space-y-2">
          <Row k="PV" v={`${fmtW(pv)} W`} color="#f0cc80" />
          <Row k="LOAD" v={`${fmtW(load)} W`} color="#cfe9db" />
          <Row
            k="NET"
            v={`${net >= 0 ? '▶ +' : '◀ '}${fmtW(net)} W`}
            color={net >= 0 ? '#8dffbf' : '#ff8a6a'}
            note={net >= 0 ? 'export' : 'import'}
          />
        </dl>
        <div className="mb-4 mt-auto grid grid-cols-4 gap-1.5 pt-5">
          {TILE_ORDER.map((id) => {
            const Icon = ICONS[id]
            const isOn = day.on[id][k]
            const isEnabled = enabled[id]
            return (
              <button
                key={id}
                type="button"
                onClick={() => setEnabled((e) => ({ ...e, [id]: !e[id] }))}
                aria-pressed={isEnabled}
                title={`${APPLIANCES.find((a) => a.id === id)!.name} — click to ${isEnabled ? 'remove from' : 'add to'} today's plan`}
                className={`flex flex-col items-center gap-1 border px-1 py-2 text-[9px] tracking-[0.1em] transition-colors ${
                  !isEnabled
                    ? 'border-dashed border-[#1d3428] text-[#3d5a4b]'
                    : isOn
                      ? 'border-[#8dffbf] bg-[#8dffbf]/15 text-[#8dffbf] shadow-[0_0_12px_rgb(141_255_191/0.25)]'
                      : 'border-[#2a4a3a] text-[#7f9c8d]'
                }`}
              >
                <Icon size={16} strokeWidth={1.6} />
                {id}
              </button>
            )
          })}
        </div>

        <div className="flex items-baseline justify-between border-t border-[#1d3428] pt-3 text-[10px] tracking-[0.12em]">
          <span>Mode</span>
          <span className="text-[#f0cc80]">{mode === 'smart' ? 'Solar-aware' : 'Fixed timers'}</span>
        </div>
      </div>

      {/* chart + controls */}
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-line p-0.5" role="group" aria-label="Scheduling mode">
            {(['smart', 'fixed'] as const).map((md) => (
              <button
                key={md}
                type="button"
                onClick={() => setMode(md)}
                aria-pressed={mode === md}
                className={`px-3 py-1.5 font-mono text-micro uppercase transition-colors ${
                  mode === md ? 'bg-gold text-[#091410]' : 'text-ink-faint hover:text-ink'
                }`}
              >
                {md === 'smart' ? 'Solar-aware' : 'Fixed timers'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-8 items-center gap-2 border border-line px-3 font-mono text-micro uppercase text-ink-soft hover:border-gold hover:text-ink"
              aria-label={playing ? 'Pause simulation' : 'Play simulation'}
            >
              {playing ? <Pause size={12} /> : <Play size={12} />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEnabled({ WASH: true, DISH: true, HEAT: true, EV: true })
                setMode('smart')
                setT(6)
              }}
              className="flex h-8 w-8 items-center justify-center border border-line text-ink-soft hover:border-gold hover:text-ink"
              aria-label="Reset simulation"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>

        <div className="relative mt-4 border border-line bg-bg-subtle/60 p-3">
          <svg
            viewBox={`0 0 ${CW} ${CH + 70}`}
            className="block h-auto w-full cursor-ew-resize touch-none select-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setPlaying(false)
              scrub(e)
            }}
            onPointerMove={(e) => e.buttons === 1 && scrub(e)}
            role="img"
            aria-label="24-hour chart of solar generation, household load and appliance run times"
          >
            {/* grid */}
            {[2, 4, 6].map((kw) => (
              <g key={kw}>
                <line x1="0" x2={CW} y1={yOf(kw * 1000)} y2={yOf(kw * 1000)} className="stroke-line" strokeDasharray="3 5" />
                <text x="4" y={yOf(kw * 1000) - 4} fontSize="9" className="fill-ink-faint" fontFamily="'Martian Mono Variable', monospace">
                  {kw} kW
                </text>
              </g>
            ))}
            <path d={pvPath} className="fill-viz-1/25 stroke-viz-1" strokeWidth="1.5" />
            <path d={importPath} className="fill-viz-2/35" />
            <path d={loadPath} fill="none" className="stroke-ink" strokeWidth="1.5" />

            {/* appliance lanes */}
            {APPLIANCES.map((a, row) => {
              const y = CH + 12 + row * 14
              return (
                <g key={a.id}>
                  <text x="0" y={y + 8} fontSize="8.5" className="fill-ink-faint" fontFamily="'Martian Mono Variable', monospace">
                    {a.id}
                  </text>
                  <line x1="40" x2={CW} y1={y + 5} y2={y + 5} className="stroke-line" />
                  {day.on[a.id].map((isOn, i) =>
                    isOn ? (
                      <rect
                        key={i}
                        x={Math.max(40, xOf(i))}
                        y={y}
                        width={CW / N + 0.4}
                        height="10"
                        className={day.pv[i] >= day.load[i] ? 'fill-viz-1' : 'fill-viz-2'}
                      />
                    ) : null,
                  )}
                </g>
              )
            })}

            {/* cursor */}
            <line x1={(t / 24) * CW} x2={(t / 24) * CW} y1="0" y2={CH + 66} className="stroke-ink-soft" strokeWidth="1.5" />
            <circle cx={(t / 24) * CW} cy={yOf(pv)} r="4" className="fill-viz-1 stroke-bg" strokeWidth="2" />
          </svg>
          <div className="mt-1 flex justify-between font-mono text-micro text-ink-faint">
            {['00', '06', '12', '18', '24'].map((h) => (
              <span key={h}>{h}:00</span>
            ))}
          </div>
          <label className="sr-only" htmlFor="sf-time">
            Time of day
          </label>
          <input
            id="sf-time"
            type="range"
            min={0}
            max={23.75}
            step={0.25}
            value={t}
            onChange={(e) => {
              setPlaying(false)
              setT(Number(e.target.value))
            }}
            className="mt-3 w-full accent-gold"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-micro uppercase text-ink-soft">
          <span className="flex items-center gap-2">
            <i className="h-2 w-3 rounded-[2px] bg-viz-1/40 ring-1 ring-inset ring-viz-1" /> Solar
          </span>
          <span className="flex items-center gap-2">
            <i className="h-[1.5px] w-3 bg-ink" /> House load
          </span>
          <span className="flex items-center gap-2">
            <i className="h-2 w-3 rounded-[2px] bg-viz-2/50" /> Grid import
          </span>
          <span className="flex items-center gap-2">
            <i className="h-2 w-3 rounded-[2px] bg-viz-1" /> Appliance on solar
          </span>
          <span className="flex items-center gap-2">
            <i className="h-2 w-3 rounded-[2px] bg-viz-2" /> Appliance on grid
          </span>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-faint">
          Drag across the chart to move through the day. Click an appliance tile to drop it from the day.
        </p>
      </div>
    </div>
  )
}

function Row({ k, v, color, note }: { k: string; v: string; color: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="tracking-[0.12em] text-[#7f9c8d]">
        {k}
        {note && <span className="ml-2 text-[9px] text-[#4f6e5e]">{note}</span>}
      </dt>
      <dd className="font-dot text-xl font-bold tabular-nums" style={{ color }}>
        {v}
      </dd>
    </div>
  )
}
