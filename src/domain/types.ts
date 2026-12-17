export type BreadType = 'Crusty' | 'Long' | 'Soft'
export type Rarity = 'Common' | 'Rare' | 'Legendary'
export type MoveKind = 'attack' | 'boost' | 'guard' | 'aoe'

export interface Move {
  name: string
  kind: MoveKind
  /** Attack power; boost/guard moves use 0 or the effect size. */
  power: number
  description: string
  /** Optional type used for effectiveness (defaults to the user's bread type). */
  type?: BreadType
}

export interface Bread {
  id: string
  name: string
  type: BreadType
  rarity: Rarity
  level: number
  maxHp: number
  moves: [Move, Move, Move, Move]
  weightG: number
  premium: boolean
}

/** A bread spawn at a partner bakery on the Hunt map. */
export interface Bakery {
  id: string
  breadId: string
  lat: number
  lng: number
  partnerBakery: string
}

export interface Victory {
  code: string
  breadId: string
  xp: number
  /** Epoch ms when the code expires. */
  expiresAt: number
  redeemed: boolean
}

export interface ActiveBattle {
  spawnId: string
  breadId: string
}
