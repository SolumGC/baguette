import {
  DEFAULT_LENGTH_CM, MAX_SLICES, MIN_SLICES, clampSlices, slicesForThickness,
} from '../../domain/slicing'

export const MIN_THICKNESS_CM = 0.5
export const MAX_THICKNESS_CM = 15
export const MIN_LENGTH_CM = 5
export const MAX_LENGTH_CM = 100
export const MAX_CRUST_CM = 5

export type SliceMode = 'equal' | 'thickness'

export interface SliceSettings {
  lengthCm: number
  mode: SliceMode
  slices: number
  thicknessCm: number
  endCrustCm: number
}

export const SETTINGS_KEY = 'bagute-slice-settings'

export const DEFAULT_SETTINGS: SliceSettings = {
  lengthCm: DEFAULT_LENGTH_CM,
  mode: 'equal',
  slices: 10,
  thicknessCm: 3,
  endCrustCm: 0,
}

const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback

/** Coerce unknown stored data into valid settings. */
export function sanitiseSettings(raw: unknown): SliceSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_SETTINGS
  return {
    lengthCm: num(r.lengthCm, MIN_LENGTH_CM, MAX_LENGTH_CM, d.lengthCm),
    mode: r.mode === 'thickness' ? 'thickness' : 'equal',
    slices: clampSlices(num(r.slices, MIN_SLICES, MAX_SLICES, d.slices)),
    thicknessCm: num(r.thicknessCm, MIN_THICKNESS_CM, MAX_THICKNESS_CM, d.thicknessCm),
    endCrustCm: num(r.endCrustCm, 0, MAX_CRUST_CM, d.endCrustCm),
  }
}

export function loadSettings(): SliceSettings {
  try {
    const text = localStorage.getItem(SETTINGS_KEY)
    return sanitiseSettings(text ? JSON.parse(text) : null)
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(s: SliceSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch {
    /* storage unavailable or full: settings just won't persist */
  }
}

/** Slice count actually used, from either mode. */
export function effectiveSlices(s: SliceSettings): number {
  return s.mode === 'thickness'
    ? slicesForThickness(s.lengthCm, s.thicknessCm, s.endCrustCm)
    : clampSlices(s.slices)
}
