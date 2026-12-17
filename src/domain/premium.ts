import type { Bread } from './types'

/** True when a premium bread must be shown locked to the current user. */
export function isBreadLocked(bread: Pick<Bread, 'premium'>, isPremium: boolean): boolean {
  return bread.premium && !isPremium
}
