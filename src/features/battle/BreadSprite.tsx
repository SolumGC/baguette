import type { BreadType } from '../../domain/types'

/** Simple CSS bread: long loaves for Long, round for the rest. */
export default function BreadSprite({ type, flip }: { type: BreadType; flip?: boolean }) {
  return (
    <div
      className={`sprite sprite--${type.toLowerCase()}${flip ? ' sprite--flip' : ''}`}
      aria-hidden="true"
    >
      <span className="sprite__score" />
      <span className="sprite__score" />
      <span className="sprite__score" />
      <span className="sprite__shadow" />
    </div>
  )
}
