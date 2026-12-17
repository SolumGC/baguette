import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS, SETTINGS_KEY, effectiveSlices, loadSettings, sanitiseSettings, saveSettings,
} from './settings'

describe('slice settings', () => {
  beforeEach(() => localStorage.clear())

  it('defaults when nothing is stored or data is corrupt', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    localStorage.setItem(SETTINGS_KEY, '{not json')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
  it('round-trips saved settings', () => {
    const s = { ...DEFAULT_SETTINGS, lengthCm: 45, slices: 7, mode: 'thickness' as const, endCrustCm: 1.5 }
    saveSettings(s)
    expect(loadSettings()).toEqual(s)
  })
  it('sanitises out-of-range and wrong-typed values', () => {
    const s = sanitiseSettings({ lengthCm: 'x', slices: 500, thicknessCm: -3, endCrustCm: 99, mode: 'weird' })
    expect(s.lengthCm).toBe(DEFAULT_SETTINGS.lengthCm)
    expect(s.slices).toBe(30)
    expect(s.thicknessCm).toBe(0.5)
    expect(s.endCrustCm).toBe(5)
    expect(s.mode).toBe('equal')
    expect(sanitiseSettings(42)).toEqual(DEFAULT_SETTINGS)
  })
  it('derives slice count by mode', () => {
    expect(effectiveSlices({ ...DEFAULT_SETTINGS, slices: 8 })).toBe(8)
    expect(effectiveSlices({ ...DEFAULT_SETTINGS, mode: 'thickness', thicknessCm: 2.5 })).toBe(12)
  })
})
