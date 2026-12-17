import { describe, expect, it } from 'vitest'
import {
  chooseEnemyMove, computeDamage, createBattle, makeFighter, pickFighter, playTurn,
  typeEffectiveness, xpForVictory, type BattleState,
} from './battle'
import { getBread } from '../data/breads'
import { MOVES } from '../data/moves'

const mid = () => 0.5 // spread = 1.0
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] }

const fresh = (p = 'le-baguette', e = 'rustic-sourdough'): BattleState =>
  createBattle(getBread(p), getBread(e))

describe('typeEffectiveness', () => {
  it('is cyclic: Crusty > Soft > Long > Crusty', () => {
    expect(typeEffectiveness('Crusty', 'Soft')).toBe(1.5)
    expect(typeEffectiveness('Soft', 'Long')).toBe(1.5)
    expect(typeEffectiveness('Long', 'Crusty')).toBe(1.5)
    expect(typeEffectiveness('Soft', 'Crusty')).toBe(0.5)
    expect(typeEffectiveness('Crusty', 'Long')).toBe(0.5)
    expect(typeEffectiveness('Long', 'Soft')).toBe(0.5)
    expect(typeEffectiveness('Long', 'Long')).toBe(1)
  })
})

describe('computeDamage', () => {
  const baguette = makeFighter(getBread('le-baguette'))
  const bap = makeFighter(getBread('bap'))
  it('uses move type vs defender type', () => {
    expect(computeDamage(baguette, bap, MOVES.crustSlam, mid)).toBe(60) // 40 * 1.5
    expect(computeDamage(baguette, makeFighter(getBread('bloomer')), MOVES.crustSlam, mid)).toBe(40)
  })
  it('applies boost stages and guard', () => {
    expect(computeDamage({ ...baguette, atkStage: 2 }, makeFighter(getBread('bloomer')), MOVES.crustSlam, mid)).toBe(80)
    expect(computeDamage(baguette, { ...bap, guardTurns: 1 }, MOVES.crustSlam, mid)).toBe(30)
  })
  it('aoe ignores guard', () => {
    expect(computeDamage(baguette, { ...bap, guardTurns: 2 }, MOVES.crumbShower, mid)).toBe(
      computeDamage(baguette, bap, MOVES.crumbShower, mid),
    )
  })
  it('varies within +/-10% with rng', () => {
    const b = makeFighter(getBread('bloomer'))
    expect(computeDamage(baguette, b, MOVES.crustSlam, () => 0)).toBe(36)
    expect(computeDamage(baguette, b, MOVES.crustSlam, () => 0.999)).toBe(44)
  })
})

describe('createBattle', () => {
  it('starts at turn 1, full HP, ongoing', () => {
    const s = fresh()
    expect(s.turn).toBe(1)
    expect(s.status).toBe('ongoing')
    expect(s.player.hp).toBe(94)
    expect(s.enemy.hp).toBe(90)
    expect(s.log[0]).toBe('A wild Rustic Sourdough appeared!')
  })
})

describe('playTurn', () => {
  it('does not mutate and ignores bad indices', () => {
    const s = fresh()
    const snapshot = JSON.stringify(s)
    playTurn(s, 0, mid)
    expect(JSON.stringify(s)).toBe(snapshot)
    expect(playTurn(s, 9, mid)).toBe(s)
  })

  it('attack damages enemy, enemy replies, turn advances, log text matches style', () => {
    const next = playTurn(fresh(), 0, mid)
    expect(next.enemy.hp).toBeLessThan(90)
    expect(next.player.hp).toBeLessThan(94)
    expect(next.turn).toBe(2)
    expect(next.log.some((l) => l.startsWith('Le Baguette used Crust Slam.'))).toBe(true)
    expect(next.log.some((l) => l.startsWith('Rustic Sourdough used'))).toBe(true)
  })

  it('super effective hit logs "It\'s super crumbly!"', () => {
    const next = playTurn(fresh('le-baguette', 'bap'), 0, mid)
    expect(next.log.some((l) => l.includes("Le Baguette used Crust Slam. It's super crumbly!"))).toBe(true)
  })

  it('resisted hit logs not very crumbly', () => {
    const next = playTurn(fresh('le-baguette', 'ficelle'), 0, mid) // Crusty vs Long
    expect(next.log.some((l) => l.includes('Crust Slam. It\'s not very crumbly'))).toBe(true)
  })

  it('boost raises atk stages (capped) and logs', () => {
    let s = fresh()
    s = playTurn(s, 1, mid)
    expect(s.player.atkStage).toBe(2)
    expect(s.log.some((l) => l.includes('Le Baguette used Yeast Rise. Attack rose by 2!'))).toBe(true)
    s = playTurn(playTurn(s, 1, mid), 1, mid)
    expect(s.player.atkStage).toBeLessThanOrEqual(6)
    expect(s.player.atkStage).toBe(6)
    s = { ...s, status: 'ongoing' }
    const capped = playTurn(s, 1, mid)
    expect(capped.log.some((l) => l.includes("can't go any higher"))).toBe(true)
  })

  it('guard halves the next enemy attack and wears off after its turns', () => {
    const noGuard = playTurn(fresh('le-baguette', 'ficelle'), 3 /* guard */, () => 0.5)
    const plain = fresh('le-baguette', 'ficelle')
    // same enemy move with and without guard: damage taken with guard is lower
    const hit = playTurn(plain, 1, () => 0.5) // boost instead of guard
    expect(94 - noGuard.player.hp).toBeLessThan(94 - hit.player.hp)
    expect(noGuard.player.guardTurns).toBe(1)
    const after = playTurn(noGuard, 1, mid)
    expect(after.player.guardTurns).toBe(0)
  })

  it('enemy guard halves two consecutive player attacks, then wears off', () => {
    let s = fresh('le-baguette', 'bloomer')
    s = { ...s, enemy: { ...s.enemy, hp: 500, maxHp: 500, guardTurns: 2 } }
    const plain = playTurn({ ...s, enemy: { ...s.enemy, guardTurns: 0 } }, 0, mid)
    const dmgPlain = 500 - plain.enemy.hp
    const r1 = playTurn(s, 0, mid)
    expect(500 - r1.enemy.hp).toBe(Math.round(dmgPlain / 2))
    expect(r1.enemy.guardTurns).toBe(1)
    const r2 = playTurn(r1, 0, mid)
    expect(r2.enemy.guardTurns).toBe(0)
    expect(r1.enemy.hp - r2.enemy.hp).toBe(Math.round(dmgPlain / 2))
    const r3 = playTurn(r2, 0, mid)
    expect(r2.enemy.hp - r3.enemy.hp).toBe(dmgPlain)
  })

  it('player Butter Shield (2) halves two enemy attacks', () => {
    const r1 = playTurn(fresh('le-baguette', 'ficelle'), 3, mid)
    expect(r1.player.guardTurns).toBe(1)
    const r2 = playTurn(r1, 1, mid)
    expect(r2.player.guardTurns).toBe(0)
  })

  it('aoe hits and logs', () => {
    const next = playTurn(fresh('le-baguette', 'bloomer'), 2, mid)
    expect(next.enemy.hp).toBeLessThan(70)
    expect(next.log.some((l) => l.includes('Crumb Shower. Crumbs fly everywhere!'))).toBe(true)
  })

  it('win: enemy faints, no enemy reply, status won, finished state is frozen', () => {
    const s = fresh('le-baguette', 'bap')
    const nearDead: BattleState = { ...s, enemy: { ...s.enemy, hp: 1 } }
    const won = playTurn(nearDead, 0, mid)
    expect(won.status).toBe('won')
    expect(won.enemy.hp).toBe(0)
    expect(won.player.hp).toBe(94)
    expect(won.log).toContain('Bap fainted!')
    expect(won.log[won.log.length - 1]).toBe('You beat the Bap!')
    expect(playTurn(won, 0, mid)).toBe(won)
  })

  it('lose: player faints, status lost', () => {
    const s = fresh('bap', 'sourdough-starter-reserve')
    const nearDead: BattleState = { ...s, player: { ...s.player, hp: 1 } }
    const lost = playTurn(nearDead, 3, mid)
    expect(lost.status).toBe('lost')
    expect(lost.player.hp).toBe(0)
    expect(lost.log).toContain('Bap fainted!')
  })

  it('a full battle with the starter against a Lv12 bread terminates and is winnable', () => {
    let s = fresh()
    for (let i = 0; i < 40 && s.status === 'ongoing'; i++) s = playTurn(s, i === 0 ? 1 : 0, mid)
    expect(s.status).toBe('won')
  })
})

describe('chooseEnemyMove', () => {
  it('prefers the effective attack', () => {
    const enemy = makeFighter(getBread('bloomer')) // Crusty
    const player = makeFighter(getBread('bap')) // Soft
    const idx = chooseEnemyMove(enemy, player, () => 0.99)
    expect(enemy.moves[idx].kind === 'attack' || enemy.moves[idx].kind === 'aoe').toBe(true)
    expect(enemy.moves[idx].name).toBe('Crust Slam')
  })
  it('guards when hurt and rng allows', () => {
    const enemy = { ...makeFighter(getBread('bloomer')), hp: 10 }
    const idx = chooseEnemyMove(enemy, makeFighter(getBread('bap')), seq(0.1))
    expect(enemy.moves[idx].kind).toBe('guard')
  })
  it('is deterministic for a given rng', () => {
    const e = makeFighter(getBread('ficelle'))
    const p = makeFighter(getBread('le-baguette'))
    expect(chooseEnemyMove(e, p, seq(0.3, 0.6))).toBe(chooseEnemyMove(e, p, seq(0.3, 0.6)))
  })
})

describe('helpers', () => {
  it('xpForVictory gives 120 for Lv12', () => {
    expect(xpForVictory(getBread('rustic-sourdough'))).toBe(120)
  })
  it('pickFighter rejects an empty list', () => {
    expect(() => pickFighter([])).toThrow()
  })
  it('pickFighter chooses the highest level', () => {
    expect(pickFighter([getBread('bap'), getBread('le-baguette'), getBread('bloomer')]).id).toBe('le-baguette')
  })
})
