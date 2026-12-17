import { useRef } from 'react'
import { cutLines, type Point } from '../../domain/slicing'

export interface LoafGeometry {
  start: Point
  end: Point
  halfWidth: number
}

interface Props {
  width: number
  height: number
  loaf: LoafGeometry
  lengthCm: number
  slices: number
  endCrustCm: number
  /** Index of the cut to cut next; cuts before it are done. */
  currentCut: number
  onChange: (loaf: LoafGeometry) => void
}

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))

/** Map a client (css px) position to image px inside a displayed rect, clamped to the image. */
export function clientToImage(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  width: number,
  height: number,
): Point {
  return {
    x: clamp(((clientX - rect.left) / rect.width) * width, width),
    y: clamp(((clientY - rect.top) / rect.height) * height, height),
  }
}

/** SVG cut guides over the photo, with draggable and keyboard-nudgeable loaf end handles. */
export default function SliceOverlay({
  width, height, loaf, lengthCm, slices, endCrustCm, currentCut, onChange,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef<'start' | 'end' | null>(null)
  const lines = cutLines(loaf.start, loaf.end, loaf.halfWidth, lengthCm, slices, endCrustCm)
  const unit = Math.max(width, height) / 360 // stroke sizes scale with the image

  const handleProps = (which: 'start' | 'end') => ({
    onPointerDown: (e: React.PointerEvent) => {
      dragging.current = which
      e.currentTarget.setPointerCapture?.(e.pointerId)
      e.preventDefault()
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (dragging.current !== which || !svgRef.current) return
      const r = svgRef.current.getBoundingClientRect()
      onChange({ ...loaf, [which]: clientToImage(e.clientX, e.clientY, r, width, height) })
    },
    onPointerUp: () => { dragging.current = null },
    onPointerCancel: () => { dragging.current = null },
    onKeyDown: (e: React.KeyboardEvent) => {
      const stepPx = (e.shiftKey ? 0.05 : 0.01) * Math.max(width, height)
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!d) return
      e.preventDefault()
      const p = loaf[which]
      onChange({
        ...loaf,
        [which]: { x: clamp(p.x + d[0] * stepPx, width), y: clamp(p.y + d[1] * stepPx, height) },
      })
    },
  })

  const cur = lines[currentCut]
  let label: { left: number; top: number; below: boolean } | null = null
  if (cur) {
    const topPct = (Math.min(cur.a.y, cur.b.y) / height) * 100
    const below = topPct < 12
    const topEnd = cur.a.y < cur.b.y ? cur.a : cur.b
    const botEnd = cur.a.y < cur.b.y ? cur.b : cur.a
    const end = below ? botEnd : topEnd
    label = {
      left: Math.min(88, Math.max(12, (end.x / width) * 100)),
      top: (end.y / height) * 100,
      below,
    }
  }

  return (
    <>
      <svg
        ref={svgRef}
        className="slice-overlay"
        viewBox={`0 0 ${width} ${height}`}
        data-testid="slice-overlay"
      >
        {lines.map((l) => {
          const state = l.index < currentCut ? 'done' : l.index === currentCut ? 'current' : 'todo'
          return (
            <line
              key={l.index}
              data-testid={`cut-${l.index + 1}`}
              data-state={state}
              className={`cut cut--${state}`}
              x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y}
              strokeWidth={(state === 'current' ? 3 : 2) * unit}
              strokeDasharray={state === 'done' ? undefined : `${5 * unit} ${4 * unit}`}
            />
          )
        })}
        {(['start', 'end'] as const).map((which) => (
          <g key={which}>
            <circle
              className="handle"
              cx={loaf[which].x} cy={loaf[which].y} r={8 * unit}
              strokeWidth={2.5 * unit}
            />
            <circle
              data-testid={`handle-${which}`}
              className="handle-hit"
              cx={loaf[which].x} cy={loaf[which].y} r={24 * unit}
              role="slider"
              tabIndex={0}
              aria-label={`Loaf ${which === 'start' ? 'left' : 'right'} end. Use arrow keys to move`}
              aria-valuemin={0}
              aria-valuemax={Math.round(width)}
              aria-valuenow={Math.round(loaf[which].x)}
              {...handleProps(which)}
            />
          </g>
        ))}
      </svg>
      {label && (
        <span
          className={`cut-label${label.below ? ' cut-label--below' : ''}`}
          style={{ left: `${label.left}%`, top: `${label.top}%` }}
        >
          Cut {currentCut + 1} here
        </span>
      )}
    </>
  )
}
