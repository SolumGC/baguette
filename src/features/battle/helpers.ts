/** Spawn used by the demo "Quick battle" button: a free, mid-level bread. */
export const QUICK_BATTLE_SPAWN_ID = 's1'

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
