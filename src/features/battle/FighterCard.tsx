import type { Fighter } from '../../domain/battle'

export default function FighterCard({ fighter, side }: { fighter: Fighter; side: 'player' | 'enemy' }) {
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100))
  return (
    <div className={`fighter-card fighter-card--${side}`} data-testid={`${side}-card`}>
      <div className="fighter-card__row">
        <strong>{fighter.name}</strong>
        <span className="fighter-card__lv">Lv {fighter.level}</span>
      </div>
      <div
        className="hp-bar"
        role="progressbar"
        aria-label={`${fighter.name} HP`}
        aria-valuemin={0}
        aria-valuemax={fighter.maxHp}
        aria-valuenow={fighter.hp}
      >
        <div className={`hp-bar__fill hp-bar__fill--${side}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="fighter-card__meta">
        Type: {fighter.type} · {fighter.hp} / {fighter.maxHp} HP
        {fighter.atkStage > 0 && <span className="fighter-card__chip"> +{fighter.atkStage} atk</span>}
        {fighter.guardTurns > 0 && <span className="fighter-card__chip"> guard</span>}
      </div>
    </div>
  )
}
