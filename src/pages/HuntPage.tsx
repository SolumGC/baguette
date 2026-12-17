import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import HuntMap from '../features/hunt/HuntMap'
import { SPAWNS } from '../data/spawns'
import { useGameStore } from '../store'
import { formatMiles, isNear, pointNear, routePoints, walkingMinutes } from '../features/hunt/geo'
import { buildSpawnViews, defaultSpawn, GLYPH } from '../features/hunt/spawnView'
import { useUserLocation } from '../features/hunt/useUserLocation'
import '../features/hunt/hunt.css'

export default function HuntPage() {
  const navigate = useNavigate()
  const isPremium = useGameStore((s) => s.isPremium)
  const selectedSpawnId = useGameStore((s) => s.selectedSpawnId)
  const ownedCount = useGameStore((s) => s.basket.length)
  const selectSpawn = useGameStore((s) => s.selectSpawn)
  const { position, setPosition } = useUserLocation()
  const [routeTo, setRouteTo] = useState<string | null>(null)
  const [showInfo, setShowInfo] = useState(false)

  const views = useMemo(() => buildSpawnViews(SPAWNS, position, isPremium), [position, isPremium])
  const selected = views.find((v) => v.spawn.id === selectedSpawnId) ?? defaultSpawn(views)
  const routeActive = !!selected && routeTo === selected.spawn.id && !selected.locked
  const route = useMemo(
    () => (routeActive && selected ? routePoints(position, selected.spawn) : null),
    [routeActive, selected, position],
  )
  const mapSpawns = useMemo(
    () => views.map((v) => ({
      id: v.spawn.id, lat: v.spawn.lat, lng: v.spawn.lng,
      glyph: GLYPH[v.bread.type], label: v.locked ? `${v.bread.name} (locked)` : v.bread.name, rare: v.rare, locked: v.locked,
    })),
    [views],
  )

  const pick = (id: string) => {
    selectSpawn(id)
    setShowInfo(false)
  }

  const placeNearby = () => {
    if (!selected) return
    setPosition(pointNear(selected.spawn, 20))
  }

  const battle = () => {
    if (!selected) return
    // Persist the choice even when it was only the implicit default; Battle reads selectedSpawnId.
    selectSpawn(selected.spawn.id)
    navigate('/battle')
  }

  const nearSelected = !!selected && isNear(position, selected.spawn)

  return (
    <main className="hunt" data-testid="hunt-page">
      <HuntMap
        user={position}
        spawns={mapSpawns}
        selectedId={selected?.spawn.id ?? null}
        route={route}
        onSelect={pick}
      />
      <div className="hunt__brand">Baguté</div>
      <div className="hunt__count" data-testid="bread-count">🧺 {ownedCount} breads</div>
      <button type="button" className="hunt__demo" onClick={placeNearby} disabled={!selected}>
        Demo: place me near it
      </button>

      {selected && (
        <section className="hunt-card" data-testid="hunt-card" aria-label="Selected bread">
          <div className="hunt-card__row">
            <div className="hunt-card__icon" aria-hidden="true">
              {selected.locked ? '🔒' : GLYPH[selected.bread.type]}
            </div>
            <div className="hunt-card__body">
              <div className="hunt-card__kicker">
                {selected.locked ? 'PREMIUM BREAD' : 'WILD BREAD SPOTTED'}
              </div>
              <h2 className="hunt-card__name">{selected.bread.name}</h2>
              <div className="hunt-card__meta">
                Lv {selected.bread.level} · {selected.spawn.partnerBakery} · {formatMiles(selected.distanceM)} ·{' '}
                {walkingMinutes(selected.distanceM)} min
              </div>
            </div>
          </div>
          {showInfo && (
            <dl className="hunt-card__info" data-testid="hunt-info">
              <dt>Type</dt><dd>{selected.bread.type}</dd>
              <dt>Rarity</dt><dd>{selected.bread.rarity}</dd>
              <dt>HP</dt><dd>{selected.bread.maxHp}</dd>
              <dt>Weight</dt><dd>{selected.bread.weightG} g</dd>
            </dl>
          )}
          <div className="hunt-card__actions">
            {selected.locked ? (
              <Link to="/premium" className="btn hunt-card__primary">Unlock with Premium</Link>
            ) : routeActive || nearSelected ? (
              <button type="button" className="btn hunt-card__primary" onClick={battle}>
                I'm here, Battle!
              </button>
            ) : (
              <button type="button" className="btn hunt-card__primary" onClick={() => setRouteTo(selected.spawn.id)}>
                Start route
              </button>
            )}
            <button
              type="button"
              className="hunt-card__info-btn"
              aria-label="Bread info"
              aria-pressed={showInfo}
              onClick={() => setShowInfo((v) => !v)}
            >
              i
            </button>
          </div>
        </section>
      )}
    </main>
  )
}
