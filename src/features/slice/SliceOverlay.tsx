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

/** SVG cut guides over the photo, with draggable loaf end handles. */
export default function SliceOverlay({
  width, height, loaf, lengthCm, slices, endCrustCm, currentCut, onChange,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const lines = cutLines(loaf.start, loaf.end, loaf.halfWidth, lengthCm, slices, endCrustCm)
  const unit = Math.max(width, height) / 360 // stroke sizes scale with the image

  const toImage = (e: React.PointerEvent): Point => {
    const r = svgRef.current!.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - r.left) / r.width) * width, width),
      y: clamp(((e.clientY - r.top) / r.height) * height, height),
    }
  }
  const drag = (which: 'start' | 'end') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      e.preventDefault()
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      onChange({ ...loaf, [which]: toImage(e) })
    },
  })

  const cur = lines[currentCut]
  const label = cur && {
    left: ((cur.a.y < cur.b.y ? cur.a.x : cur.b.x) / width) * 100,
    top: (Math.min(cur.a.y, cur.b.y) / height) * 100,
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
          <circle
            key={which}
            data-testid={`handle-${which}`}
            className="handle"
            cx={loaf[which].x} cy={loaf[which].y} r={9 * unit}
            strokeWidth={2.5 * unit}
            {...drag(which)}
          />
        ))}
      </svg>
      {label && (
        <span
          className="cut-label"
          style={{ left: `${label.left}%`, top: `${label.top}%` }}
        >
          Cut {currentCut + 1} here
        </span>
      )}
    </>
  )
}
