import type { Move } from '../domain/types'

export const MOVES = {
  crustSlam: { name: 'Crust Slam', kind: 'attack', power: 40, type: 'Crusty', description: 'Crusty · 40 pwr' },
  yeastRise: { name: 'Yeast Rise', kind: 'boost', power: 2, description: 'Boost · +2 atk' },
  crumbShower: { name: 'Crumb Shower', kind: 'aoe', power: 25, type: 'Soft', description: 'Soft · hits all' },
  butterShield: { name: 'Butter Shield', kind: 'guard', power: 2, description: 'Guard · 2 turns' },
  longJab: { name: 'Long Jab', kind: 'attack', power: 35, type: 'Long', description: 'Long · 35 pwr' },
  softBounce: { name: 'Soft Bounce', kind: 'attack', power: 30, type: 'Soft', description: 'Soft · 30 pwr' },
  seedBarrage: { name: 'Seed Barrage', kind: 'aoe', power: 30, type: 'Crusty', description: 'Crusty · hits all' },
  goldenGlaze: { name: 'Golden Glaze', kind: 'guard', power: 3, description: 'Guard · 3 turns' },
  proofing: { name: 'Proofing', kind: 'boost', power: 3, description: 'Boost · +3 atk' },
} satisfies Record<string, Move>
