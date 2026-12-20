import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  animate,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  m,
  type MotionValue,
} from 'framer-motion'
import { useFinePointer, usePrefersReducedMotion } from '@/lib/hooks'

/* Board geometry, in board units (1 unit ≈ 0.1 mm) */
const W = 560
const H = 360
const T = 12

type Kind = 'module' | 'qfn' | 'ldo' | 'xtal' | 'usb' | 'cap' | 'res' | 'led' | 'sw' | 'header'
type Part = {
  id: string
  kind: Kind
  x: number
  y: number
  w: number
  h: number
  d: number
  lift: number
  text?: string[]
  /** `quiet` labels stay hidden in the exploded view and only show on hover or tap */
  label?: { name: string; detail: string; leader?: number; quiet?: boolean }
}

const PARTS: Part[] = [
  {
    id: 'U1', kind: 'module', x: 300, y: 56, w: 196, h: 134, d: 14, lift: 1.12,
    text: ['ESP32-S3', 'WROOM · 2.4 GHz', '◉ MN-01'],
    label: { name: 'ESP32-S3 module', detail: 'Wi-Fi · BLE · dual core', leader: 54 },
  },
  {
    id: 'U2', kind: 'qfn', x: 104, y: 150, w: 70, h: 70, d: 7, lift: 1,
    text: ['STM32', 'QFN-48'],
    label: { name: 'STM32 MCU', detail: 'Real-time I/O', leader: 28 },
  },
  {
    id: 'U3', kind: 'ldo', x: 96, y: 46, w: 50, h: 36, d: 10, lift: 0.94,
    text: ['3V3'],
    label: { name: 'LDO regulator', detail: '5 V → 3.3 V rail', leader: 44, quiet: true },
  },
  {
    id: 'Y1', kind: 'xtal', x: 206, y: 100, w: 40, h: 24, d: 8, lift: 1.05,
    label: { name: 'Crystal', detail: '40 MHz reference', leader: 66 },
  },
  {
    id: 'J1', kind: 'usb', x: -8, y: 150, w: 62, h: 76, d: 22, lift: 0.9,
    label: { name: 'USB-C', detail: '5 V in · data', leader: 24 },
  },
  {
    id: 'P1', kind: 'header', x: 156, y: 296, w: 176, h: 24, d: 18, lift: 0.86,
    label: { name: 'GPIO header', detail: '8-pin · 2.54 mm', leader: 34 },
  },
  {
    id: 'SW1', kind: 'sw', x: 404, y: 244, w: 44, h: 44, d: 12, lift: 1,
    label: { name: 'Boot button', detail: 'GPIO0 strap', leader: 40, quiet: true },
  },
  {
    id: 'D1', kind: 'led', x: 481, y: 256, w: 10, h: 18, d: 6, lift: 1.1,
    label: { name: 'Status LED', detail: '3V3 power good', leader: 40, quiet: true },
  },
  { id: 'C1', kind: 'cap', x: 74, y: 104, w: 18, h: 10, d: 6, lift: 1.2 },
  { id: 'C2', kind: 'cap', x: 156, y: 104, w: 18, h: 10, d: 6, lift: 1.24 },
  { id: 'C3', kind: 'cap', x: 150, y: 126, w: 18, h: 10, d: 6, lift: 1.3 },
  { id: 'C4', kind: 'cap', x: 113, y: 126, w: 18, h: 10, d: 6, lift: 1.18 },
  { id: 'C5', kind: 'cap', x: 270, y: 100, w: 10, h: 18, d: 6, lift: 1.28 },
  { id: 'R1', kind: 'res', x: 60, y: 262, w: 18, h: 10, d: 5, lift: 1.16 },
  { id: 'R3', kind: 'res', x: 481, y: 226, w: 10, h: 18, d: 5, lift: 1.22 },
  { id: 'R4', kind: 'res', x: 377, y: 220, w: 10, h: 18, d: 5, lift: 1.14 },
]

type Rect = [number, number, number, number]

const twoTerminal = ({ x, y, w, h }: Part): Rect[] =>
  w >= h
    ? [[x - 2, y - 1, 6, h + 2], [x + w - 4, y - 1, 6, h + 2]]
    : [[x - 1, y - 2, w + 2, 6], [x - 1, y + h - 4, w + 2, 6]]

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

const PADS: Rect[] = [
  // U2 · QFN
  ...range(7).map((k): Rect => [97, 157 + 9 * k - 2, 7, 4]),
  ...range(7).map((k): Rect => [174, 157 + 9 * k - 2, 7, 4]),
  ...range(7).map((k): Rect => [115 + 9 * k - 2, 143, 4, 7]),
  ...range(7).map((k): Rect => [115 + 9 * k - 2, 220, 4, 7]),
  [119, 165, 40, 40],
  // U3 · LDO
  [101, 84, 8, 9], [117, 84, 8, 9], [133, 84, 8, 9], [103, 37, 36, 10],
  // Y1 · crystal
  [203, 97, 10, 8], [239, 97, 10, 8], [203, 120, 10, 8], [239, 120, 10, 8],
  // U1 · module castellations
  ...range(8).map((i): Rect => [294, 73 + 13 * i - 3, 10, 6]),
  ...range(9).map((i): Rect => [318 + 16 * i - 3, 186, 6, 10]),
  // J1 · USB-C
  ...[160, 175, 184, 203, 216].map((yc): Rect => [56, yc - 2.5, 8, 5]),
  [-4, 142, 14, 8], [-4, 226, 14, 8],
  // SW1
  [398, 246, 8, 10], [446, 246, 8, 10], [398, 278, 8, 10], [446, 278, 8, 10],
  // passives
  ...PARTS.filter((p) => ['cap', 'res', 'led'].includes(p.kind)).flatMap(twoTerminal),
]

const HEADER_PADS = range(8).map((i) => [167 + 22 * i, 308] as const)
const HOLES = [[20, 20], [540, 20], [20, 340], [540, 340]] as const
const FIDUCIALS = [[36, 300], [526, 76]] as const
const VIAS: [number, number][] = [
  [76, 222], [184, 131], [130, 116], [218, 61], [280, 86], [486, 294], [61, 290],
  ...range(3).flatMap((r) => range(3).map((c): [number, number] => [129 + 10 * c, 175 + 10 * r])),
  ...range(9).map((i): [number, number] => [70 + 25 * i, 12]),
  ...range(9).map((i): [number, number] => [548, 96 + 25 * i]),
]

type Trace = { d: string; w: number; pulse?: [number, number] }
const fan = (xj: number, yb: number, cx: number): Trace => ({
  d: `M${xj} 227 V${yb - 6} L${xj + 6} ${yb} H${cx - 6} L${cx} ${yb + 6} V301`,
  w: 2.5,
})

const TRACES: Trace[] = [
  { d: 'M64 160 H66 L75 151 V115', w: 4 },
  { d: 'M91 109 H98 L105 102 V93', w: 4 },
  { d: 'M137 93 V102 L144 109 H157', w: 4 },
  { d: 'M173 109 H186 L206 89 H264 L274 99 H294', w: 4, pulse: [3.4, 0] },
  { d: 'M64 175 H97', w: 2.5, pulse: [1.6, 0.4] },
  { d: 'M64 184 H97', w: 2.5, pulse: [1.6, 0.5] },
  { d: 'M64 203 H70 L77 210 V262', w: 2.5 },
  { d: 'M64 216 H70 L74 220', w: 3 },
  { d: 'M181 175 H214 L264 125 H294', w: 2.5, pulse: [2.2, 0.2] },
  { d: 'M181 184 H222 L268 138 H294', w: 2.5, pulse: [2.2, 1.1] },
  { d: 'M181 193 H230 L272 151 H294', w: 2.5 },
  { d: 'M181 202 H238 L276 164 H294', w: 2.5, pulse: [2.2, 0.7] },
  { d: 'M208 128 V136 L201 143 H171', w: 2.5 },
  { d: 'M114 137 V143', w: 2.5 },
  { d: 'M151 137 V143', w: 2.5 },
  { d: 'M167 131 H180', w: 2.5 },
  { d: 'M130 125 V120', w: 2.5 },
  { ...fan(169, 240, 321), pulse: [2.8, 0.3] },
  fan(160, 248, 299),
  { ...fan(151, 256, 277), pulse: [2.8, 1.5] },
  fan(142, 264, 255),
  fan(133, 272, 233),
  { ...fan(124, 280, 211), pulse: [2.8, 2.2] },
  fan(115, 288, 189),
  { d: 'M294 73 H262 L250 61 H222', w: 2.5 },
  { d: 'M294 86 H284', w: 2.5 },
  { d: 'M382 196 V218', w: 2.5 },
  { d: 'M382 240 V266 L398 282 H402', w: 2.5 },
  { d: 'M414 196 V232 L402 244 V248', w: 2.5, pulse: [2, 0.9] },
  { d: 'M446 196 V211 L460 225 H480', w: 2.5, pulse: [2, 1.6] },
  { d: 'M486 246 V254', w: 2.5 },
  { d: 'M486 276 V290', w: 2.5 },
  { d: 'M61 272 V286', w: 2.5 },
]

const BOTTOM_TRACES = [
  'M76 222 H120 L150 252 H300 L330 222 H420 L486 288',
  'M218 61 H160 L130 91 V116',
  'M280 86 H330 L350 66 H470 L500 96 V200',
  'M61 290 H40 V60 L52 48 H200',
]

const COPPER = '#c8783f'
const GOLD = '#e2b65c'
const MASK = '#161615'
const MASK_TRACE = '#2b2a26'
const SILK = '#f2f0ea'

function Box({ w, h, d, children }: { w: number; h: number; d: number; children?: ReactNode }) {
  return (
    <>
      <div className="pcb-face pcb-side-b" style={{ width: w, height: d, transformOrigin: 'top', transform: 'rotateX(90deg)' }} />
      <div className="pcb-face pcb-side-l" style={{ width: d, height: h, transformOrigin: 'left', transform: 'rotateY(-90deg)' }} />
      <div className="pcb-face pcb-side-r" style={{ width: d, height: h, left: w - d, transformOrigin: 'right', transform: 'rotateY(90deg)' }} />
      <div className="pcb-face pcb-side-f" style={{ width: w, height: d, top: h - d, transformOrigin: 'bottom', transform: 'rotateX(-90deg)' }} />
      <div className="pcb-face pcb-top" style={{ width: w, height: h, transform: `translateZ(${d}px)` }}>
        {children}
      </div>
    </>
  )
}

function Layer({ z0, dz, children, className = '', style }: { z0: number; dz: number; children?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`pcb-layer ${className}`} style={{ '--z0': z0, '--dz': dz, ...style } as CSSProperties}>
      {children}
    </div>
  )
}

function PartView({ p, probed, onProbe }: { p: Part; probed: boolean; onProbe: (id: string) => void }) {
  const vertical = p.h > p.w
  const style = {
    left: p.x,
    top: p.y,
    width: p.w,
    height: p.h,
    '--lift': p.lift,
    '--dir': vertical ? '180deg' : '90deg',
  } as CSSProperties

  return (
    <div
      className={`pcb-part${probed ? ' is-probed' : ''}`}
      data-kind={p.kind}
      data-label={p.label ? '' : undefined}
      style={style}
      onClick={p.label ? () => onProbe(p.id) : undefined}
    >
      <Box w={p.w} h={p.h} d={p.d}>
        {p.kind === 'module' && <ModuleTop />}
        {p.kind === 'qfn' && <span className="absolute left-[6px] top-[6px] h-[6px] w-[6px] rounded-full bg-white/30" />}
        {p.kind === 'sw' && (
          <span className="absolute inset-[9px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#3a3f44,#0c0e10_70%)] shadow-[0_0_0_2px_#8a9097]" />
        )}
        {p.kind === 'usb' && <span className="absolute inset-y-[10px] left-[6px] w-[10px] rounded-[3px] bg-[#2a2e33]" />}
        {p.text && (
          <span className="pcb-chip-text">
            {p.text.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        )}
      </Box>

      {p.kind === 'header' &&
        range(8).map((i) => (
          <div
            key={i}
            className="pcb-part"
            data-kind="pin"
            style={{ left: 8 + 22 * i, top: 9, width: 6, height: 6, transform: `translateZ(${p.d}px)` }}
          >
            <Box w={6} h={6} d={14} />
          </div>
        ))}

      {p.label && (
        <div
          className={`pcb-label${p.label.quiet ? ' is-quiet' : ''}`}
          style={{ '--d': p.d, '--leader': `${p.label.leader ?? 46}px` } as CSSProperties}
        >
          <div className="pcb-label-box">
            <b>{p.id}</b>
            {p.label.name}
            <span>{p.label.detail}</span>
          </div>
          <div className="pcb-leader" />
          <div className="pcb-anchor" />
        </div>
      )}
    </div>
  )
}

function ModuleTop() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 196 134" aria-hidden="true">
      <rect x="4" y="4" width="133" height="126" fill="none" stroke="rgba(30,34,38,0.25)" />
      <path
        d="M150 18 H184 V34 H156 V50 H184 V66 H156 V82 H184 V98 H156 V114 H184"
        fill="none"
        stroke={GOLD}
        strokeWidth="3"
        strokeLinejoin="miter"
      />
      <circle cx="146" cy="122" r="3" fill={GOLD} />
    </svg>
  )
}

function CopperLayer() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <rect x="90" y="26" width="62" height="22" fill={COPPER} />
      {TRACES.map((t, i) => (
        <path key={i} d={t.d} fill="none" stroke={COPPER} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {PADS.map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={GOLD} />
      ))}
      {HEADER_PADS.map(([cx, cy], i) =>
        i === 0 ? (
          <rect key={i} x={cx - 7} y={cy - 7} width="14" height="14" fill={GOLD} />
        ) : (
          <circle key={i} cx={cx} cy={cy} r="7" fill={GOLD} />
        ),
      )}
      {HEADER_PADS.map(([cx, cy], i) => (
        <circle key={`h${i}`} cx={cx} cy={cy} r="3" fill="#0a0a09" />
      ))}
      {VIAS.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="4" fill={GOLD} />
          <circle cx={cx} cy={cy} r="1.6" fill="#0a0a09" />
        </g>
      ))}
      {HOLES.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="10" fill={GOLD} />
          <circle cx={cx} cy={cy} r="5.5" fill="#0a0a09" />
        </g>
      ))}
      {FIDUCIALS.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3" fill={GOLD} />
      ))}
    </svg>
  )
}

function MaskLayer({ uid }: { uid: string }) {
  const id = `mask-${uid}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0.035" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={id}>
          <rect width={W} height={H} fill="#fff" />
          {PADS.map(([x, y, w, h], i) => (
            <rect key={i} x={x - 1} y={y - 1} width={w + 2} height={h + 2} fill="#000" />
          ))}
          {HEADER_PADS.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="8.5" fill="#000" />
          ))}
          {HOLES.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="11" fill="#000" />
          ))}
          {FIDUCIALS.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="7" fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${id})`}>
        <rect width={W} height={H} fill={MASK} style={{ fillOpacity: 'max(0.42, calc(0.93 - var(--e, 0) * 0.55))' }} />
        <rect width={W} height={H} fill={`url(#${id}-sheen)`} />
        <rect x="90" y="26" width="62" height="22" fill={MASK_TRACE} />
        {TRACES.map((t, i) => (
          <path key={i} d={t.d} fill="none" stroke={MASK_TRACE} strokeWidth={t.w + 0.6} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {VIAS.map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="4.4" fill={MASK_TRACE} />
        ))}
      </g>
      <g>
        {TRACES.filter((t) => t.pulse).map((t, i) => (
          <path
            key={i}
            d={t.d}
            pathLength={100}
            className="pcb-pulse"
            strokeWidth={t.w + 1.2}
            style={{ '--dur': `${t.pulse![0]}s`, '--delay': `${t.pulse![1]}s` } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  )
}

const SILK_LABELS: [string, number, number, ('start' | 'middle' | 'end')?][] = [
  ['U1', 300, 210, 'start'],
  ['U2', 104, 238, 'start'],
  ['U3', 90, 64, 'end'],
  ['Y1', 252, 116, 'start'],
  ['J1', 26, 246, 'middle'],
  ['P1', 150, 312, 'end'],
  ['SW1', 426, 300, 'middle'],
  ['D1', 500, 270, 'start'],
  ['C1', 83, 98, 'middle'],
  ['C2', 165, 98, 'middle'],
  ['C3', 159, 122, 'middle'],
  ['C4', 104, 134, 'end'],
  ['C5', 266, 117, 'end'],
  ['R1', 82, 270, 'start'],
  ['R3', 500, 238, 'start'],
  ['R4', 368, 232, 'end'],
]

function SilkLayer() {
  const outline = (x: number, y: number, w: number, h: number) => (
    <rect x={x - 3.5} y={y - 3.5} width={w + 7} height={h + 7} fill="none" stroke={SILK} strokeWidth="1.1" />
  )
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" fontFamily="'Martian Mono Variable', ui-monospace, monospace">
      {PARTS.filter((p) => !['cap', 'res', 'led'].includes(p.kind)).map((p) => (
        <g key={p.id}>{outline(p.x, p.y, p.w, p.h)}</g>
      ))}
      <circle cx="98" cy="144" r="2" fill={SILK} />
      <circle cx="292" cy="62" r="2" fill={SILK} />
      {SILK_LABELS.map(([t, x, y, anchor]) => (
        <text key={t} x={x} y={y} fill={SILK} fontSize="8" textAnchor={anchor} letterSpacing="0.5">
          {t}
        </text>
      ))}
      {['3V3', 'GND', 'TX', 'RX', 'IO4', 'IO5', 'IO6', 'IO7'].map((t, i) => (
        <text key={t} x={167 + 22 * i} y={331} fill={SILK} fontSize="6.5" textAnchor="middle">
          {t}
        </text>
      ))}
      <text x="22" y="76" fill={SILK} fontSize="7" transform="rotate(-90 22 76)" textAnchor="end" letterSpacing="2">
        5V · USB
      </text>
      <g transform="translate(372 312)">
        <rect x="0" y="0" width="22" height="22" fill="none" stroke={SILK} strokeWidth="1.4" />
        <text x="11" y="15" fill={SILK} fontSize="9" fontWeight="700" textAnchor="middle">
          MN
        </text>
        <text x="30" y="9" fill={SILK} fontSize="8" letterSpacing="1">
          MN-01 · CONTROLLER
        </text>
        <text x="30" y="20" fill={SILK} fontSize="6.5" letterSpacing="1" opacity="0.8">
          REV 2026.12 · SYDNEY AU
        </text>
      </g>
      <g transform="translate(510 228)" fill={SILK}>
        {[
          [0, 0], [4, 0], [12, 0], [0, 4], [8, 4], [12, 4], [4, 8], [8, 8], [0, 12], [12, 12], [4, 12],
        ].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="3.2" height="3.2" />
        ))}
      </g>
      <path d="M440 40 h60 M440 40 v8 M500 40 v8" stroke={SILK} strokeWidth="1" fill="none" opacity="0.7" />
      <text x="470" y="36" fill={SILK} fontSize="6" textAnchor="middle" opacity="0.8">
        ANT KEEP-OUT
      </text>
    </svg>
  )
}

function BottomLayer({ uid }: { uid: string }) {
  const pid = `hatch-${uid}`
  const mid = `clear-${uid}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <pattern id={pid} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke={COPPER} strokeWidth="1.6" />
        </pattern>
        <mask id={mid}>
          <rect width={W} height={H} fill="#fff" />
          {[...VIAS, ...HEADER_PADS].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="8" fill="#000" />
          ))}
          {HOLES.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="14" fill="#000" />
          ))}
          {BOTTOM_TRACES.map((d, i) => (
            <path key={i} d={d} stroke="#000" strokeWidth="10" fill="none" />
          ))}
        </mask>
      </defs>
      <rect x="6" y="6" width={W - 12} height={H - 12} fill={`url(#${pid})`} opacity="0.75" mask={`url(#${mid})`} />
      <rect x="6" y="6" width={W - 12} height={H - 12} fill="none" stroke={COPPER} strokeWidth="2" opacity="0.8" />
      {BOTTOM_TRACES.map((d, i) => (
        <path key={i} d={d} stroke={COPPER} strokeWidth="3" fill="none" strokeLinejoin="round" />
      ))}
      {[...VIAS, ...HEADER_PADS].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="4.5" fill={COPPER} />
      ))}
    </svg>
  )
}

const STACK = [
  { name: 'Silkscreen', detail: 'legend' },
  { name: 'Soldermask', detail: 'Matte black' },
  { name: 'Top copper', detail: '1 oz · ENIG' },
  { name: 'FR-4 core', detail: '1.6 mm' },
  { name: 'Bottom copper', detail: 'GND pour' },
]

export default function PcbBoard({ progress }: { progress: MotionValue<number> }) {
  const uid = useId().replace(/:/g, '')
  const rootRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { margin: '0px 0px -10% 0px' })
  const reduced = usePrefersReducedMotion()
  const finePointer = useFinePointer()

  const [scale, setScale] = useState(0.8)
  const [on, setOn] = useState(false)
  const [probed, setProbed] = useState<string | null>(null)

  /* Fit the 560×360 board to its container */
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setScale(Math.max(0.42, Math.min(width / 640, height / 470, 1.18)))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /* Assembly on load: everything flies in, then the board powers on */
  const intro = useMotionValue(reduced ? 0 : 2.4)
  useEffect(() => {
    if (reduced) {
      intro.set(0)
      setOn(true)
      return
    }
    const ctl = animate(intro, 0, {
      duration: 1.9,
      delay: 0.25,
      ease: [0.16, 1, 0.3, 1],
      onComplete: () => setOn(true),
    })
    return () => ctl.stop()
  }, [intro, reduced])

  /* Pointer tilt + idle sway */
  const px = useSpring(0, { stiffness: 50, damping: 16 })
  const py = useSpring(0, { stiffness: 50, damping: 16 })
  const sway = useMotionValue(0)
  const swayX = useMotionValue(0)

  useEffect(() => {
    if (!finePointer || reduced) return
    const onMove = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 2)
      py.set((e.clientY / window.innerHeight - 0.5) * 2)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [finePointer, reduced, px, py])

  useAnimationFrame((t) => {
    if (reduced || !inView) return
    sway.set(Math.sin(t / 2600) * 2.6)
    swayX.set(Math.cos(t / 3400) * 1.4)
  })

  const explode = useTransform([intro, progress] as MotionValue<number>[], ([i, p]: number[]) =>
    reduced ? 0.55 : i + p,
  )
  const eVar = useTransform(explode, (v) => v.toFixed(4))
  const labelOpacity = useTransform(progress, (p) =>
    reduced ? '1' : Math.min(1, Math.max(0, (p - 0.22) / 0.3)).toFixed(3),
  )
  const rx = useTransform([py, progress, swayX] as MotionValue<number>[], ([y, p, s]: number[]) =>
    reduced ? 54 : 57 - 9 * p + y * 6 + s,
  )
  const rz = useTransform([px, sway] as MotionValue<number>[], ([x, s]: number[]) =>
    reduced ? -32 : -33 + x * 9 + s,
  )
  const nrx = useTransform(rx, (v) => -v)
  const nrz = useTransform(rz, (v) => -v)
  const stageTransform = useMotionTemplate`rotateX(${rx}deg) rotateZ(${rz}deg)`
  const billboard = useMotionTemplate`rotateZ(${nrz}deg) rotateX(${nrx}deg)`
  const stackOpacity = useTransform(progress, [0.25, 0.55], [0, 1])

  return (
    <div ref={rootRef} className={`relative h-full w-full select-none ${inView ? '' : 'pcb-paused'}`} aria-hidden="true">
      <div className="absolute inset-0 animate-[fade-in_1s_ease-out_both]">
        <div className="pcb-scene" style={{ transform: `scale(${scale})` }}>
          <m.div
            className={`pcb-stage ${on ? 'pcb-on' : ''}`}
            style={{ transform: stageTransform, '--e': eVar, '--lo': labelOpacity, '--bb': billboard } as never}
          >
            {/* ground shadow */}
            <Layer z0={-30} dz={-90}>
              <div className="absolute -inset-16 bg-[radial-gradient(closest-side,rgb(0_0_0/0.55),transparent)]" />
            </Layer>

            <Layer z0={-1} dz={-72}>
              <BottomLayer uid={uid} />
            </Layer>

            {/* FR-4 core */}
            <Layer z0={0} dz={0} style={{ '--c': '#bba46a' } as CSSProperties}>
              <Box w={W} h={H} d={T}>
                <div className="absolute inset-0 bg-[#cfbe86] bg-[repeating-linear-gradient(0deg,rgb(0_0_0/0.05)_0_1px,transparent_1px_6px),repeating-linear-gradient(90deg,rgb(0_0_0/0.05)_0_1px,transparent_1px_6px)]" />
              </Box>
            </Layer>

            <Layer z0={T + 1} dz={46}>
              <CopperLayer />
            </Layer>
            <Layer z0={T + 2} dz={92}>
              <MaskLayer uid={uid} />
            </Layer>
            <Layer z0={T + 3} dz={130}>
              <SilkLayer />
            </Layer>

            {PARTS.map((p) => (
              <PartView key={p.id} p={p} probed={probed === p.id} onProbe={(id) => setProbed((cur) => (cur === id ? null : id))} />
            ))}
          </m.div>
        </div>
      </div>

      {/* Stack-up legend (appears as the board explodes) */}
      <m.ol
        style={{ opacity: stackOpacity }}
        className="pointer-events-none absolute bottom-0 right-0 hidden w-64 border-l border-line-strong pl-4 lg:block"
      >
        <li className="label mb-2 text-accent">Stack-up · 2 layer</li>
        {STACK.map((s, i) => (
          <li key={s.name} className="grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-2 py-1 font-mono text-micro uppercase">
            <span className="text-ink-faint">L{i + 1}</span>
            <span className="whitespace-nowrap text-ink">{s.name}</span>
            <span className="whitespace-nowrap text-ink-faint">{s.detail}</span>
          </li>
        ))}
      </m.ol>
    </div>
  )
}
