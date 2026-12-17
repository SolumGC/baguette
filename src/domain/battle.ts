import type { Bread, BreadType, Move } from './types'

export type Rng = () => number
export type Side = 'player' | 'enemy'
export type BattleStatus = 'ongoing' | 'won' | 'lost'

export interface Fighter {
  breadId: string
  name: string
  type: BreadType
  level: number
  hp: number
  maxHp: number
  moves: Move[]
  /** Attack stages gained from boosts (each stage is +50% damage). */
  atkStage: number
  /** Incoming attacks still halved by Butter Shield and friends; each attack or aoe aimed at this fighter uses one up. */
  guardTurns: number
}

export interface BattleState {
  player: Fighter
  enemy: Fighter
  turn: number
  status: BattleStatus
  log: string[]
}

export const MAX_ATK_STAGE = 6
export const SUPER_EFFECTIVE = 1.5
export const NOT_VERY_EFFECTIVE = 0.5
export const GUARD_MULTIPLIER = 0.5
export const XP_PER_ENEMY_LEVEL = 10

/** Crusty beats Soft, Soft beats Long, Long beats Crusty. */
const BEATS: Record<BreadType, BreadType> = { Crusty: 'Soft', Soft: 'Long', Long: 'Crusty' }

export function typeEffectiveness(attack: BreadType, defend: BreadType): number {
  if (BEATS[attack] === defend) return SUPER_EFFECTIVE
  if (BEATS[defend] === attack) return NOT_VERY_EFFECTIVE
  return 1
}

export function makeFighter(bread: Bread): Fighter {
  return {
    breadId: bread.id,
    name: bread.name,
    type: bread.type,
    level: bread.level,
    hp: bread.maxHp,
    maxHp: bread.maxHp,
    moves: [...bread.moves],
    atkStage: 0,
    guardTurns: 0,
  }
}

export function createBattle(player: Bread, enemy: Bread): BattleState {
  return {
    player: makeFighter(player),
    enemy: makeFighter(enemy),
    turn: 1,
    status: 'ongoing',
    log: [`A wild ${enemy.name} appeared!`],
  }
}

/** XP awarded for beating a bread: 10 per level (Lv 12 gives 120, as in the victory mockup). */
export function xpForVictory(enemy: Pick<Bread, 'level'>): number {
  return enemy.level * XP_PER_ENEMY_LEVEL
}

/** Damage (at least 1) of `move`, including attack boost, type effectiveness, guard and a +-10% random spread. */
export function computeDamage(attacker: Fighter, defender: Fighter, move: Move, rng: Rng): number {
  const eff = typeEffectiveness(move.type ?? attacker.type, defender.type)
  const boost = 1 + 0.5 * attacker.atkStage
  const guard = move.kind !== 'aoe' && defender.guardTurns > 0 ? GUARD_MULTIPLIER : 1
  const spread = 0.9 + rng() * 0.2
  return Math.max(1, Math.round(move.power * boost * eff * guard * spread))
}

/** Enemy AI: guard when hurt, boost early sometimes, otherwise the strongest expected attack. */
export function chooseEnemyMove(enemy: Fighter, player: Fighter, rng: Rng): number {
  const idx = (kind: Move['kind']) => enemy.moves.findIndex((m) => m.kind === kind)
  const guard = idx('guard')
  const boost = idx('boost')
  if (guard >= 0 && enemy.guardTurns === 0 && enemy.hp / enemy.maxHp < 0.4 && rng() < 0.4) return guard
  if (boost >= 0 && enemy.atkStage < 2 && enemy.hp / enemy.maxHp > 0.5 && rng() < 0.25) return boost
  let best = -1
  let bestScore = -Infinity
  enemy.moves.forEach((m, i) => {
    if (m.kind !== 'attack' && m.kind !== 'aoe') return
    const score = m.power * typeEffectiveness(m.type ?? enemy.type, player.type) * (0.85 + rng() * 0.3)
    if (score > bestScore) {
      bestScore = score
      best = i
    }
  })
  return best >= 0 ? best : 0
}

function effectivenessText(eff: number): string {
  if (eff > 1) return " It's super crumbly!"
  if (eff < 1) return " It's not very crumbly..."
  return ''
}

/** Applies one move by `attacker` against `defender`. Returns new fighters and log lines. */
function applyMove(attacker: Fighter, defender: Fighter, move: Move, rng: Rng) {
  const log: string[] = []
  let a = attacker
  let d = defender
  if (move.kind === 'boost') {
    const stages = Math.min(move.power, MAX_ATK_STAGE - a.atkStage)
    a = { ...a, atkStage: a.atkStage + stages }
    log.push(
      stages > 0
        ? `${a.name} used ${move.name}. Attack rose by ${stages}!`
        : `${a.name} used ${move.name}. Attack can't go any higher!`,
    )
  } else if (move.kind === 'guard') {
    a = { ...a, guardTurns: move.power }
    log.push(`${a.name} used ${move.name}. It braces for ${move.power} turns!`)
  } else {
    const dmg = Math.min(d.hp, computeDamage(a, d, move, rng))
    const eff = typeEffectiveness(move.type ?? a.type, d.type)
    d = { ...d, hp: d.hp - dmg, guardTurns: Math.max(0, d.guardTurns - 1) }
    const verb = move.kind === 'aoe' ? ' Crumbs fly everywhere!' : ''
    log.push(`${a.name} used ${move.name}.${verb}${effectivenessText(eff)} (-${dmg} HP)`)
  }
  if (d.hp <= 0) log.push(`${d.name} fainted!`)
  return { a, d, log }
}

/**
 * Plays one round: the player's chosen move, then (if the enemy is still standing) the enemy's reply.
 * Pure: returns a new state and never mutates the input.
 */
export function playTurn(state: BattleState, moveIndex: number, rng: Rng = Math.random): BattleState {
  if (state.status !== 'ongoing') return state
  const move = state.player.moves[moveIndex]
  if (!move) return state

  const log = [...state.log]
  const first = applyMove(state.player, state.enemy, move, rng)
  let player = first.a
  let enemy = first.d
  log.push(...first.log)

  if (enemy.hp > 0) {
    const enemyMove = enemy.moves[chooseEnemyMove(enemy, player, rng)]
    const second = applyMove(enemy, player, enemyMove, rng)
    enemy = second.a
    player = second.d
    log.push(...second.log)
  }

  let status: BattleStatus = 'ongoing'
  if (enemy.hp <= 0) {
    status = 'won'
    log.push(`You beat the ${enemy.name}!`)
  } else if (player.hp <= 0) {
    status = 'lost'
    log.push(`${player.name} was beaten. The ${enemy.name} got away.`)
  }
  return { player, enemy, turn: status === 'ongoing' ? state.turn + 1 : state.turn, status, log }
}

/** Highest-level bread (then highest HP) of a non-empty list. The caller filters out locked breads. */
export function pickFighter(owned: Bread[]): Bread {
  if (owned.length === 0) throw new Error('pickFighter needs at least one bread')
  return [...owned].sort((x, y) => y.level - x.level || y.maxHp - x.maxHp)[0]
}
