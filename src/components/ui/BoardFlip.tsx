import { useState } from 'react'
import Img from './Img'

type Props = {
  front: string
  back: string
  frontAlt: string
  backAlt: string
  sizes: string
  priority?: boolean
  /** Board outline inside the render, in % of the image box: [left, top, right, bottom] insets */
  outline?: [number, number, number, number]
  /** Dimension labels drawn on the outline, e.g. ['76.6 mm', '59.1 mm'] */
  dims?: [string, string]
  className?: string
}

/**
 * A board render that turns over to show its other side (rotateY), with
 * optional dimension lines on the board outline like a mechanical drawing.
 * Click the board or use the Top / Bottom switch.
 */
export default function BoardFlip({ front, back, frontAlt, backAlt, sizes, priority, outline, dims, className = '' }: Props) {
  const [flipped, setFlipped] = useState(false)
  const [l, t, r, b] = outline ?? [0, 0, 0, 0]

  return (
    <figure className={className}>
      <div className={`relative bg-black ${dims ? 'pb-4 pl-4 pr-11 pt-11 sm:pr-12 sm:pt-12' : ''}`}>
        <div className="relative">
          {dims && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 font-mono text-[10px] tracking-[0.08em] text-[#e2b65c]">
              {/* width, above the board */}
              <div className="absolute -top-7 flex items-center" style={{ left: `${l}%`, right: `${r}%` }}>
                <span className="h-3 w-px bg-current" />
                <span className="h-px flex-1 bg-current opacity-50" />
                <span className="px-2 opacity-90">{dims[0]}</span>
                <span className="h-px flex-1 bg-current opacity-50" />
                <span className="h-3 w-px bg-current" />
              </div>
              {/* height, right of the board */}
              <div className="absolute -right-7 flex w-3 flex-col items-center" style={{ top: `${t}%`, bottom: `${b}%` }}>
                <span className="h-px w-3 bg-current" />
                <span className="w-px flex-1 bg-current opacity-50" />
                <span className="whitespace-nowrap py-2 opacity-90 [writing-mode:vertical-rl]">{dims[1]}</span>
                <span className="w-px flex-1 bg-current opacity-50" />
                <span className="h-px w-3 bg-current" />
              </div>
            </div>
          )}

          <div className="cursor-pointer [perspective:1800px]" onClick={() => setFlipped((f) => !f)}>
            <div className={`board-flip ${flipped ? 'is-flipped' : ''}`}>
              <div className="board-face" aria-hidden={flipped || undefined}>
                <Img src={front} alt={frontAlt} sizes={sizes} priority={priority} className="block h-auto w-full" />
              </div>
              <div className="board-face board-face-back" aria-hidden={!flipped || undefined}>
                <Img src={back} alt={backAlt} sizes={sizes} className="block h-auto w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-[#21402f] bg-black px-4 py-3 font-mono text-micro uppercase text-white/60">
        <span>KiCad 3D render · {flipped ? 'Bottom' : 'Top'} side</span>
        <span className="flex border border-white/15 p-0.5" role="group" aria-label="Board side">
          {(['Top', 'Bottom'] as const).map((side) => {
            const on = (side === 'Bottom') === flipped
            return (
              <button
                key={side}
                type="button"
                aria-pressed={on}
                onClick={() => setFlipped(side === 'Bottom')}
                className={`px-2.5 py-1 transition-colors ${on ? 'bg-[#e2b65c] text-[#091410]' : 'text-white/70 hover:text-white'}`}
              >
                {side}
              </button>
            )
          })}
        </span>
      </figcaption>
    </figure>
  )
}
