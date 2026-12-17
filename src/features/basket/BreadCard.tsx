import { Link } from 'react-router-dom'
import type { Bread } from '../../domain/types'

const SHAPE: Record<Bread['type'], { w: number; h: number }> = {
  Long: { w: 86, h: 24 },
  Crusty: { w: 48, h: 34 },
  Soft: { w: 46, h: 30 },
}

export default function BreadCard({ bread, locked }: { bread: Bread; locked: boolean }) {
  const { w, h } = SHAPE[bread.type]
  const body = (
    <>
      <div className="bread-card__art">
        <span
          className={`bread-card__loaf bread-card__loaf--${bread.rarity.toLowerCase()}`}
          style={{ width: w, height: h }}
          aria-hidden="true"
        />
        {locked && <span className="bread-card__lock" aria-label="Locked">🔒</span>}
      </div>
      <div className="bread-card__name">{bread.name}</div>
      <div className="bread-card__meta">
        <span>{bread.type} · Lv {bread.level}</span>
        <span className={`rarity rarity--${bread.rarity.toLowerCase()}`}>{bread.rarity}</span>
      </div>
    </>
  )
  return locked ? (
    <Link to="/premium" className="bread-card bread-card--locked" data-testid={`bread-${bread.id}`}>
      {body}
      <div className="bread-card__upsell">Premium only · Unlock</div>
    </Link>
  ) : (
    <div className="bread-card" data-testid={`bread-${bread.id}`}>{body}</div>
  )
}
