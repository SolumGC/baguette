import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ActiveBattle, Victory } from '../domain/types'
import { STARTER_BREAD_ID } from '../data/breads'

export const XP_PER_LEVEL = 100
export const VICTORY_TTL_MS = 15 * 60 * 1000

export interface GameState {
  basket: string[]
  xp: number
  level: number
  isPremium: boolean
  activeBattle: ActiveBattle | null
  lastVictory: Victory | null
  selectedSpawnId: string | null
  /** Spawns already won and claimed; they cannot be fought again. */
  claimedSpawnIds: string[]

  addToBasket: (breadId: string) => void
  addXp: (amount: number) => void
  setPremium: (value: boolean) => void
  selectSpawn: (spawnId: string | null) => void
  startBattle: (battle: ActiveBattle) => void
  endBattle: () => void
  /** Records a win: issues a code, adds the bread and XP. Returns the victory. */
  recordVictory: (breadId: string, xp: number, now?: number, rand?: () => number) => Victory
  redeemVictory: () => void
  markSpawnClaimed: (spawnId: string) => void
  /** Seeds the basket with the six breads shown in the basket mockup (demo helper). */
  seedDemoBasket: () => void
  reset: () => void
}

export const DEMO_BASKET_IDS = [
  'le-baguette', 'rustic-sourdough', 'bloomer', 'ficelle', 'cottage-loaf', 'bap',
]

export const levelForXp = (xp: number) => 1 + Math.floor(xp / XP_PER_LEVEL)

const initial = {
  basket: [STARTER_BREAD_ID],
  xp: 0,
  level: 1,
  isPremium: false,
  activeBattle: null,
  lastVictory: null,
  selectedSpawnId: null,
  claimedSpawnIds: [] as string[],
}

export function generateCode(rand: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(rand() * alphabet.length)]
  return `BGT-${s}`
}

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      ...initial,
      addToBasket: (breadId) =>
        set((s) => (s.basket.includes(breadId) ? s : { basket: [...s.basket, breadId] })),
      addXp: (amount) =>
        set((s) => {
          const xp = s.xp + amount
          return { xp, level: levelForXp(xp) }
        }),
      setPremium: (value) => set({ isPremium: value }),
      selectSpawn: (spawnId) => set({ selectedSpawnId: spawnId }),
      startBattle: (battle) => set({ activeBattle: battle }),
      endBattle: () => set({ activeBattle: null }),
      // Callers must gate premium breads (see isBreadLocked); the store does not enforce it.
      recordVictory: (breadId, xp, now = Date.now(), rand = Math.random) => {
        const victory: Victory = {
          code: generateCode(rand),
          breadId,
          xp,
          expiresAt: now + VICTORY_TTL_MS,
          redeemed: false,
        }
        set((s) => {
          const newXp = s.xp + xp
          return {
            basket: s.basket.includes(breadId) ? s.basket : [...s.basket, breadId],
            xp: newXp,
            level: levelForXp(newXp),
            lastVictory: victory,
            activeBattle: null,
          }
        })
        return victory
      },
      redeemVictory: () =>
        set((s) => (s.lastVictory ? { lastVictory: { ...s.lastVictory, redeemed: true } } : s)),
      markSpawnClaimed: (spawnId) =>
        set((s) => (s.claimedSpawnIds.includes(spawnId) ? s : { claimedSpawnIds: [...s.claimedSpawnIds, spawnId] })),
      seedDemoBasket: () =>
        set((s) => ({ basket: [...new Set([...s.basket, ...DEMO_BASKET_IDS])] })),
      reset: () => set({ ...initial }),
    }),
    {
      name: 'bagute-store',
      // activeBattle/selectedSpawnId are session-only: no engine state is persisted to resume a battle.
      partialize: (s) => ({
        basket: s.basket,
        xp: s.xp,
        isPremium: s.isPremium,
        lastVictory: s.lastVictory,
        claimedSpawnIds: s.claimedSpawnIds,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>
        const merged = { ...current, ...p }
        return { ...merged, level: levelForXp(merged.xp) }
      },
    },
  ),
)
