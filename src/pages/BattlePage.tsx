import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BREADS, getBread } from '../data/breads'
import { SPAWNS } from '../data/spawns'
import { pickFighter } from '../domain/battle'
import { isBreadLocked } from '../domain/premium'
import { useGameStore } from '../store'
import BattleArena from '../features/battle/BattleArena'
import { QUICK_BATTLE_SPAWN_ID } from '../features/battle/helpers'
import '../features/battle/battle.css'

export default function BattlePage() {
  const navigate = useNavigate()
  const activeBattle = useGameStore((s) => s.activeBattle)
  const selectedSpawnId = useGameStore((s) => s.selectedSpawnId)
  const basket = useGameStore((s) => s.basket)
  const isPremium = useGameStore((s) => s.isPremium)
  const selectSpawn = useGameStore((s) => s.selectSpawn)
  const startBattle = useGameStore((s) => s.startBattle)

  const spawnId = activeBattle?.spawnId ?? selectedSpawnId
  const spawn = SPAWNS.find((s) => s.id === spawnId)

  useEffect(() => {
    if (spawn && !activeBattle) startBattle({ spawnId: spawn.id, breadId: spawn.breadId })
  }, [spawn, activeBattle, startBattle])

  const quick = () => {
    const s = SPAWNS.find((x) => x.id === QUICK_BATTLE_SPAWN_ID)!
    selectSpawn(s.id)
    startBattle({ spawnId: s.id, breadId: s.breadId })
  }

  if (!spawn) {
    return (
      <main className="page battle-empty" data-testid="battle-page">
        <div style={{ fontSize: 56 }} aria-hidden="true">🥖</div>
        <h1>No bread to battle yet</h1>
        <p>Pick a bread on the Hunt map, walk over, and challenge it here.</p>
        <Link className="btn" to="/">Go to the Hunt map</Link>
        <button className="btn btn--ghost" onClick={quick}>Quick battle (demo)</button>
      </main>
    )
  }

  const enemy = getBread(spawn.breadId)
  if (isBreadLocked(enemy, isPremium)) {
    return (
      <main className="page battle-empty" data-testid="battle-page">
        <div style={{ fontSize: 56 }} aria-hidden="true">🔒</div>
        <h1>{enemy.name} is a premium dough</h1>
        <p>Unlock Baguté Premium to battle and claim it.</p>
        <button className="btn" onClick={() => navigate('/premium')}>See Premium</button>
        <Link className="btn btn--ghost" to="/" onClick={() => { useGameStore.getState().endBattle(); selectSpawn(null) }}>Back to the hunt</Link>
      </main>
    )
  }

  const owned = BREADS.filter((b) => basket.includes(b.id) && !isBreadLocked(b, isPremium))
  const player = pickFighter(owned.length ? owned : [getBread('le-baguette')])
  return <BattleArena key={spawn.id} spawn={spawn} enemy={enemy} player={player} />
}
