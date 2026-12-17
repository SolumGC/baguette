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

  addToBasket: (breadId: string) => void
  addXp: (amount: number) => void
  setPremium: (value: boolean) => void
  selectSpawn: (spawnId: string | null) => void
  startBattle: (battle: ActiveBattle) => void
  endBattle: () => void
  /** Records a win: issues a code, adds the bread and XP. Returns the victory. */
  recordVictory: (breadId: string, xp: number, now?: number) => Victory
  redeemVictory: () => void
  reset: () => void
}

const initial = {
  basket: [STARTER_BREAD_ID],
  xp: 0,
  level: 1,
  isPremium: false,
  activeBattle: null,
  lastVictory: null,
  selectedSpawnId: null,
}

export function generateCode(rand: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(rand() * alphabet.length)]
  return `BGT-${s}`
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...initial,
      addToBasket: (breadId) =>
        set((s) => (s.basket.includes(breadId) ? s : { basket: [...s.basket, breadId] })),
      addXp: (amount) =>
        set((s) => {
          const xp = s.xp + amount
          return { xp, level: 1 + Math.floor(xp / XP_PER_LEVEL) }
        }),
      setPremium: (value) => set({ isPremium: value }),
      selectSpawn: (spawnId) => set({ selectedSpawnId: spawnId }),
      startBattle: (battle) => set({ activeBattle: battle }),
      endBattle: () => set({ activeBattle: null }),
      recordVictory: (breadId, xp, now = Date.now()) => {
        const victory: Victory = {
          code: generateCode(),
          breadId,
          xp,
          expiresAt: now + VICTORY_TTL_MS,
          redeemed: false,
        }
        get().addToBasket(breadId)
        get().addXp(xp)
        set({ lastVictory: victory, activeBattle: null })
        return victory
      },
      redeemVictory: () =>
        set((s) => (s.lastVictory ? { lastVictory: { ...s.lastVictory, redeemed: true } } : s)),
      reset: () => set({ ...initial }),
    }),
    {
      name: 'bagute-store',
      partialize: (s) => ({
        basket: s.basket,
        xp: s.xp,
        level: s.level,
        isPremium: s.isPremium,
        activeBattle: s.activeBattle,
        lastVictory: s.lastVictory,
        selectedSpawnId: s.selectedSpawnId,
      }),
    },
  ),
)
