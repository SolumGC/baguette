import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createBattle, playTurn, xpForVictory, type BattleState } from '../../domain/battle'
import type { Bakery, Bread } from '../../domain/types'
import { useGameStore } from '../../store'
import BreadSprite from './BreadSprite'
import FighterCard from './FighterCard'
import './battle.css'

interface Props {
  spawn: Bakery
  enemy: Bread
  player: Bread
  /** Called when the battle is won, before the spawn is marked claimed. */
  onWon?: () => void
  onLeave?: () => void
}

/** Renders a line with the move name highlighted, e.g. "Le Baguette used **Crust Slam**. ..." */
export function LogLine({ text }: { text: string }) {
  const m = /^(.*? used )(.+?)(\..*)$/.exec(text)
  if (!m) return <>{text}</>
  return (
    <>
      {m[1]}
      <b className="log-move">{m[2]}</b>
      {m[3]}
    </>
  )
}

export default function BattleArena({ spawn, enemy, player, onWon, onLeave }: Props) {
  const navigate = useNavigate()
  const endBattle = useGameStore((s) => s.endBattle)
  const selectSpawn = useGameStore((s) => s.selectSpawn)
  const [state, setState] = useState<BattleState>(() => createBattle(player, enemy))
  /** Whether this fight issued a code (false when the bread was already owned). */
  const [issuedCode, setIssuedCode] = useState(false)

  const over = state.status !== 'ongoing'

  const play = (index: number) => {
    if (state.status !== 'ongoing') return
    const next = playTurn(state, index)
    setState(next)
    if (next.status === 'won') {
      // The win is recorded the moment the final blow lands, so leaving never loses the loaf.
      onWon?.()
      const store = useGameStore.getState()
      if (!store.basket.includes(enemy.id)) {
        store.recordVictory(enemy.id, xpForVictory(enemy))
        setIssuedCode(true)
      }
      store.markSpawnClaimed(spawn.id)
    }
  }
  const leave = () => {
    onLeave?.()
    endBattle()
    selectSpawn(null)
    navigate('/')
  }
  const retry = () => setState(createBattle(player, enemy))

  return (
    <main className="page battle" data-testid="battle-page">
      <header className="battle__header">
        <button className="battle__back" aria-label="Back to the hunt" onClick={leave}>‹</button>
        <span className="battle__title">Battle at {spawn.partnerBakery}</span>
        <span className="battle__turn">Turn {state.turn}</span>
      </header>

      <FighterCard fighter={state.enemy} side="enemy" />
      <div className="battle__stage">
        <div className={`battle__enemy${state.enemy.hp <= 0 ? ' is-fainted' : ''}`}>
          <BreadSprite type={state.enemy.type} />
        </div>
        <div className={`battle__player${state.player.hp <= 0 ? ' is-fainted' : ''}`}>
          <BreadSprite type={state.player.type} flip />
        </div>
      </div>
      <FighterCard fighter={state.player} side="player" />

      <div className="battle__log" role="log" aria-live="polite" data-testid="battle-log">
        {state.log.slice(-2).map((l, i) => (
          <div key={`${state.log.length}-${i}`}><LogLine text={l} /></div>
        ))}
      </div>

      {!over && (
        <div className="battle__moves">
          {state.player.moves.map((m, i) => (
            <button
              key={m.name}
              className={`move${i === 0 ? ' move--primary' : ''}`}
              onClick={() => play(i)}
            >
              <strong>{m.name}</strong>
              <small>{m.description}</small>
            </button>
          ))}
        </div>
      )}

      {state.status === 'won' && (
        <div className="battle__end" data-testid="battle-won">
          <p>You beat the {enemy.name}!</p>
          {issuedCode ? (
            <button className="btn" onClick={() => navigate('/victory')}>Show my claim code</button>
          ) : (
            <>
              <p className="battle__note">You already own this bread, so no new code or XP.</p>
              <button className="btn" onClick={leave}>Back to the hunt</button>
            </>
          )}
        </div>
      )}
      {state.status === 'lost' && (
        <div className="battle__end" data-testid="battle-lost">
          <p>The {enemy.name} got away. No loaf this time.</p>
          <button className="btn" onClick={retry}>Try again</button>
          <button className="btn btn--ghost" onClick={leave}>Back to the hunt</button>
        </div>
      )}
    </main>
  )
}
