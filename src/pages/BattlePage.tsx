import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BREADS, getBread } from '../data/breads'
import { SPAWNS } from '../data/spawns'
import { pickFighter } from '../domain/battle'
import { isBreadLocked } from '../domain/premium'
import { useGameStore } from '../store'
import BattleArena from '../features/battle/BattleArena'
import { QUICK_BATTLE_SPAWN_ID } from '../features/battle/helpers'
import '../features/battle/battle.css'

/**
 * `activeBattle` is only a pointer to the spawn being fought (arena state is local and not resumable).
 * The spawn the user just picked (`selectedSpawnId`) always wins over a stale `activeBattle`.
 */
export default function BattlePage() {
  const activeBattle = useGameStore((s) => s.activeBattle)
  const selectedSpawnId = useGameStore((s) => s.selectedSpawnId)
  const claimedSpawnIds = useGameStore((s) => s.claimedSpawnIds)
  const basket = useGameStore((s) => s.basket)
  const isPremium = useGameStore((s) => s.isPremium)
  const selectSpawn = useGameStore((s) => s.selectSpawn)
  const startBattle = useGameStore((s) => s.startBattle)
  const endBattle = useGameStore((s) => s.endBattle)
  /** Spawn won in this visit; its arena stays open even though the win marks it claimed. */
  const [enteredId, setEnteredId] = useState<string | null>(null)

  const spawn = SPAWNS.find((s) => s.id === (selectedSpawnId ?? activeBattle?.spawnId))
  const enemy = spawn ? getBread(spawn.breadId) : null
  const entered = !!spawn && enteredId === spawn.id
  const blocked =
    !!spawn && !entered && (isBreadLocked(enemy!, isPremium) || claimedSpawnIds.includes(spawn.id))

  useEffect(() => {
    if (spawn && !blocked && activeBattle?.spawnId !== spawn.id && !claimedSpawnIds.includes(spawn.id)) {
      startBattle({ spawnId: spawn.id, breadId: spawn.breadId })
    }
  }, [spawn, blocked, activeBattle, claimedSpawnIds, startBattle])

  const quick = () => {
    const s = SPAWNS.find((x) => x.id === QUICK_BATTLE_SPAWN_ID)!
    setEnteredId(s.id) // demo battle bypasses the "already claimed" gate
    selectSpawn(s.id)
    startBattle({ spawnId: s.id, breadId: s.breadId })
  }
  const backToHunt = () => {
    endBattle()
    selectSpawn(null)
  }

  if (!spawn || !enemy) {
    return (
      <main className="page battle-empty" data-testid="battle-page">
        <div className="battle-empty__icon" aria-hidden="true">🥖</div>
        <h1>No bread to battle yet</h1>
        <p>Pick a bread on the Hunt map, walk over, and challenge it here.</p>
        <Link className="btn" to="/">Go to the Hunt map</Link>
        <button className="btn btn--ghost" onClick={quick}>Quick battle (demo)</button>
      </main>
    )
  }

  if (blocked && isBreadLocked(enemy, isPremium)) {
    return (
      <main className="page battle-empty" data-testid="battle-page">
        <div className="battle-empty__icon" aria-hidden="true">🔒</div>
        <h1>{enemy.name} is a premium dough</h1>
        <p>Unlock Baguté Premium to battle and claim it.</p>
        <Link className="btn" to="/premium">See Premium</Link>
        <Link className="btn btn--ghost" to="/" onClick={backToHunt}>Back to the hunt</Link>
      </main>
    )
  }

  if (blocked) {
    return (
      <main className="page battle-empty" data-testid="battle-page">
        <div className="battle-empty__icon" aria-hidden="true">✅</div>
        <h1>Already claimed</h1>
        <p>You have already beaten the {enemy.name} at {spawn.partnerBakery}. Find another bread on the Hunt map.</p>
        <Link className="btn" to="/" onClick={backToHunt}>Back to the hunt</Link>
        <button className="btn btn--ghost" onClick={quick}>Quick battle (demo)</button>
      </main>
    )
  }

  const owned = BREADS.filter((b) => basket.includes(b.id) && !isBreadLocked(b, isPremium))
  const player = pickFighter(owned.length ? owned : [getBread('le-baguette')])
  return (
    <BattleArena
      key={spawn.id}
      spawn={spawn}
      enemy={enemy}
      player={player}
      onWon={() => setEnteredId(spawn.id)}
      onLeave={() => setEnteredId(null)}
    />
  )
}
