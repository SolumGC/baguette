import { BREADS, BREAD_BY_ID, getBread, STARTER_BREAD_ID } from './breads'
import { DEFAULT_CENTRE, SPAWNS } from './spawns'

describe('bread catalogue', () => {
  it('has at least 12 breads and 5 premium', () => {
    expect(BREADS.length).toBeGreaterThanOrEqual(12)
    expect(BREADS.filter((b) => b.premium).length).toBeGreaterThanOrEqual(5)
  })
  it('has unique ids and 4 moves each', () => {
    expect(new Set(BREADS.map((b) => b.id)).size).toBe(BREADS.length)
    for (const b of BREADS) {
      expect(b.moves).toHaveLength(4)
      expect(b.maxHp).toBeGreaterThan(0)
    }
  })
  it('includes the named breads and starter', () => {
    for (const n of ['Rustic Sourdough', 'Le Baguette', 'Bloomer', 'Ficelle', 'Cottage Loaf', 'Bap', 'Cornish Split',
      'Sourdough Starter Reserve', 'Brioche Doré', 'Pain de Campagne Noir', 'Ciabatta Gran Riserva', 'Seeded Rye']) {
      expect(BREADS.some((b) => b.name === n)).toBe(true)
    }
    expect(BREAD_BY_ID[STARTER_BREAD_ID].premium).toBe(false)
  })
  it('getBread throws for unknown ids', () => {
    expect(() => getBread('nope')).toThrow()
  })
  it('spawns reference real breads and include premium and non-premium', () => {
    expect(SPAWNS.length).toBeGreaterThanOrEqual(8)
    for (const s of SPAWNS) expect(BREAD_BY_ID[s.breadId]).toBeDefined()
    expect(SPAWNS.some((s) => BREAD_BY_ID[s.breadId].premium)).toBe(true)
    expect(SPAWNS.some((s) => !BREAD_BY_ID[s.breadId].premium)).toBe(true)
  })
  it('Le Baguette matches the battle mockup moves', () => {
    expect(BREAD_BY_ID['le-baguette'].moves.map((m) => m.name)).toEqual(
      ['Crust Slam', 'Yeast Rise', 'Crumb Shower', 'Butter Shield'])
  })
  it('every move kind is covered across the catalogue and spawns are near the centre', () => {
    const kinds = new Set(BREADS.flatMap((b) => b.moves.map((m) => m.kind)))
    expect(kinds).toEqual(new Set(['attack', 'boost', 'guard', 'aoe']))
    for (const s of SPAWNS) {
      expect(Math.abs(s.lat - DEFAULT_CENTRE.lat)).toBeLessThan(0.02)
      expect(Math.abs(s.lng - DEFAULT_CENTRE.lng)).toBeLessThan(0.02)
    }
  })
})
