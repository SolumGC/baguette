import { useMemo, useReducer, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { createBattle, playTurn, xpForVictory } from '../../domain/battle'
import type { Bakery, Bread } from '../../domain/types'
import { useGameStore } from '../../store'
import BreadSprite from './BreadSprite'
import FighterCard from './FighterCard'
import './battle.css'

interface Props {
  spawn: Bakery
  enemy: Bread
  player: Bread
}

/** Renders a line with the move name highlighted, e.g. "Le Baguette used **Crust Slam**. ..." */
function LogLine({ text }: { text: string }) {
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

export default function BattleArena({ spawn, enemy, player }: Props) {
  const navigate = useNavigate()
  const recordVictory = useGameStore((s) => s.recordVictory)
  const endBattle = useGameStore((s) => s.endBattle)
  const selectSpawn = useGameStore((s) => s.selectSpawn)
  const claimed = useRef(false)

  const [state, dispatch] = useReducer(
    (s: ReturnType<typeof createBattle>, a: { type: 'move'; index: number } | { type: 'reset' }) =>
      a.type === 'reset' ? createBattle(player, enemy) : playTurn(s, a.index),
    undefined,
    () => createBattle(player, enemy),
  )

  const lastLines = useMemo(() => state.log.slice(-2), [state.log])
  const over = state.status !== 'ongoing'

  const claim = () => {
    if (claimed.current || state.status !== 'won') return
    claimed.current = true
    recordVictory(enemy.id, xpForVictory(enemy))
    selectSpawn(null)
    navigate('/victory')
  }
  const leave = () => {
    endBattle()
    selectSpawn(null)
    navigate('/')
  }
  const retry = () => dispatch({ type: 'reset' })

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
        {lastLines.map((l, i) => (
          <div key={`${state.log.length}-${i}`}><LogLine text={l} /></div>
        ))}
      </div>

      {!over && (
        <div className="battle__moves">
          {state.player.moves.map((m, i) => (
            <button
              key={m.name}
              className={`move${i === 0 ? ' move--primary' : ''}`}
              onClick={() => dispatch({ type: 'move', index: i })}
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
          <button className="btn" onClick={claim}>Claim your loaf</button>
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
