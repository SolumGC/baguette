import { describe, expect, it } from 'vitest'
import {
  clampSlices, cutCount, cutLines, cutPositionsCm, cutPositionsPx, lunchIdea,
  sliceThicknessCm, slicesForThickness, usableLengthCm,
} from './slicing'

describe('slicing maths', () => {
  it('clamps slices to 2-30 and rounds', () => {
    expect(clampSlices(1)).toBe(2)
    expect(clampSlices(99)).toBe(30)
    expect(clampSlices(4.6)).toBe(5)
    expect(clampSlices(NaN)).toBe(2)
  })
  it('gives N-1 evenly spaced cuts (mockup: 10 slices of 30 cm = 3.0 cm, 9 cuts)', () => {
    const cuts = cutPositionsCm(30, 10)
    expect(cuts).toHaveLength(9)
    expect(cutCount(10)).toBe(9)
    expect(cuts[0]).toBeCloseTo(3)
    expect(cuts[8]).toBeCloseTo(27)
    expect(sliceThicknessCm(30, 10)).toBeCloseTo(3)
  })
  it('end-crust allowance trims both ends', () => {
    expect(usableLengthCm(30, 2)).toBe(26)
    const cuts = cutPositionsCm(30, 4, 2)
    expect(cuts[0]).toBeCloseTo(2 + 6.5)
    expect(cuts[2]).toBeCloseTo(2 + 19.5)
    expect(sliceThicknessCm(30, 4, 2)).toBeCloseTo(6.5)
    expect(usableLengthCm(3, 5)).toBe(0)
  })
  it('works out slices from a target thickness', () => {
    expect(slicesForThickness(30, 3)).toBe(10)
    expect(slicesForThickness(30, 2.0, 2)).toBe(13)
    expect(slicesForThickness(30, 0.1)).toBe(30)
    expect(slicesForThickness(30, 100)).toBe(2)
    expect(slicesForThickness(30, 0)).toBe(2)
  })
  it('maps cuts to pixels along a span, including reversed spans', () => {
    expect(cutPositionsPx(100, 400, 30, 3)).toEqual([200, 300])
    expect(cutPositionsPx(400, 100, 30, 3)).toEqual([300, 200])
    expect(cutPositionsPx(0, 10, 0, 3)).toEqual([])
  })
  it('cut lines are perpendicular to the long axis on a rotated loaf', () => {
    const start = { x: 10, y: 10 }
    const end = { x: 10 + 100 * Math.cos(0.5), y: 10 + 100 * Math.sin(0.5) }
    const lines = cutLines(start, end, 20, 30, 5)
    expect(lines).toHaveLength(4)
    const axis = { x: end.x - start.x, y: end.y - start.y }
    for (const l of lines) {
      const v = { x: l.b.x - l.a.x, y: l.b.y - l.a.y }
      expect(v.x * axis.x + v.y * axis.y).toBeCloseTo(0, 6)
      expect(Math.hypot(v.x, v.y)).toBeCloseTo(40)
      const mid = { x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2 }
      const d = ((mid.x - start.x) * axis.x + (mid.y - start.y) * axis.y) / Math.hypot(axis.x, axis.y)
      expect(d).toBeCloseTo(((l.index + 1) / 5) * 100)
    }
    expect(cutLines(start, start, 20, 30, 5)).toEqual([])
  })
  it('cut lines match hand-worked vertical and 45 degree examples', () => {
    const v = cutLines({ x: 0, y: 0 }, { x: 0, y: 30 }, 5, 30, 3)
    expect(v[0].a.x).toBeCloseTo(-5)
    expect(v[0].b.x).toBeCloseTo(5)
    expect(v[0].a.y).toBeCloseTo(10)
    const d = cutLines({ x: 0, y: 0 }, { x: 30, y: 30 }, Math.SQRT2 * 5, 30, 2)
    const mid = d[0]
    expect(mid.a.x).toBeCloseTo(10)
    expect(mid.a.y).toBeCloseTo(20)
    expect(mid.b.x).toBeCloseTo(20)
    expect(mid.b.y).toBeCloseTo(10)
  })
  it('suggests lunch by slice count', () => {
    expect(lunchIdea(10)).toBe('Bruschetta')
    expect(lunchIdea(2)).toBe('Garlic bread')
    expect(lunchIdea(30)).toBe('Melba toast')
  })
})
