import { beforeEach, describe, expect, it } from 'vitest'
import { generateCode, useGameStore, VICTORY_TTL_MS } from './useGameStore'

describe('game store', () => {
  beforeEach(() => useGameStore.getState().reset())

  it('starts with the starter bread', () => {
    expect(useGameStore.getState().basket).toEqual(['le-baguette'])
  })
  it('addToBasket is idempotent', () => {
    useGameStore.getState().addToBasket('bap')
    useGameStore.getState().addToBasket('bap')
    expect(useGameStore.getState().basket.filter((b) => b === 'bap')).toHaveLength(1)
  })
  it('addXp levels up', () => {
    useGameStore.getState().addXp(250)
    expect(useGameStore.getState().level).toBe(3)
  })
  it('setPremium toggles', () => {
    useGameStore.getState().setPremium(true)
    expect(useGameStore.getState().isPremium).toBe(true)
  })
  it('recordVictory issues a code, expiry, bread and xp', () => {
    const v = useGameStore.getState().recordVictory('bloomer', 120, 1000)
    const s = useGameStore.getState()
    expect(v.code).toMatch(/^BGT-[A-Z0-9]{4}$/)
    expect(v.expiresAt).toBe(1000 + VICTORY_TTL_MS)
    expect(s.basket).toContain('bloomer')
    expect(s.xp).toBe(120)
    expect(s.lastVictory).toEqual(v)
    s.redeemVictory()
    expect(useGameStore.getState().lastVictory?.redeemed).toBe(true)
  })
  it('battle start and end', () => {
    useGameStore.getState().startBattle({ spawnId: 's1', breadId: 'bloomer' })
    expect(useGameStore.getState().activeBattle?.spawnId).toBe('s1')
    useGameStore.getState().endBattle()
    expect(useGameStore.getState().activeBattle).toBeNull()
  })
  it('generateCode is deterministic with rng', () => {
    expect(generateCode(() => 0)).toBe('BGT-AAAA')
  })
})
