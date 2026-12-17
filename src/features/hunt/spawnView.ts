import type { Bakery, Bread, BreadType } from '../../domain/types'
import { isBreadLocked } from '../../domain/premium'
import { getBread } from '../../data/breads'
import { haversineMetres, type LatLng } from './geo'

export const GLYPH: Record<BreadType, string> = { Crusty: '🍞', Long: '🥖', Soft: '🥯' }

export interface SpawnView {
  spawn: Bakery
  bread: Bread
  locked: boolean
  rare: boolean
  distanceM: number
}

export function buildSpawnViews(spawns: Bakery[], user: LatLng, isPremium: boolean): SpawnView[] {
  return spawns.map((spawn) => {
    const bread = getBread(spawn.breadId)
    return {
      spawn,
      bread,
      locked: isBreadLocked(bread, isPremium),
      rare: bread.rarity !== 'Common',
      distanceM: haversineMetres(user, spawn),
    }
  })
}

/** Nearest spawn the user can actually fight (unlocked); falls back to the nearest of all. */
export function defaultSpawn(views: SpawnView[]): SpawnView | undefined {
  const byDistance = [...views].sort((a, b) => a.distanceM - b.distanceM)
  return byDistance.find((v) => !v.locked) ?? byDistance[0]
}
