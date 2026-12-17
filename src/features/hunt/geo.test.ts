import { describe, expect, it } from 'vitest'
import {
  formatMiles, haversineMetres, isNear, pointNear, routePoints, walkingMinutes,
} from './geo'

const A = { lat: 51.5074, lng: -0.1278 }

describe('geo', () => {
  it('measures distance', () => {
    expect(haversineMetres(A, A)).toBe(0)
    // 0.01 degrees of latitude is about 1112 m
    expect(haversineMetres(A, { lat: A.lat + 0.01, lng: A.lng })).toBeCloseTo(1112, -1)
    // London to Paris is roughly 344 km
    expect(haversineMetres(A, { lat: 48.8566, lng: 2.3522 }) / 1000).toBeGreaterThan(335)
    expect(haversineMetres(A, { lat: 48.8566, lng: 2.3522 }) / 1000).toBeLessThan(350)
  })
  it('converts to walking minutes with a minimum of one', () => {
    expect(walkingMinutes(640)).toBe(8)
    expect(walkingMinutes(0)).toBe(1)
  })
  it('formats miles', () => {
    expect(formatMiles(644)).toBe('0.4 mi')
    expect(formatMiles(20)).toBe('<0.1 mi')
    expect(formatMiles(1609.344)).toBe('1.0 mi')
  })
  it('builds a dog-leg route from start to end', () => {
    const to = { lat: 51.51, lng: -0.12 }
    const r = routePoints(A, to)
    expect(r).toHaveLength(4)
    expect(r[0]).toEqual(A)
    expect(r[3]).toEqual(to)
    expect(r[1].lng).toBe(A.lng)
    expect(r[2].lat).toBe(r[1].lat)
  })
  it('places a demo point within the near threshold', () => {
    const p = pointNear(A, 20)
    expect(haversineMetres(p, A)).toBeCloseTo(20, 0)
    expect(isNear(p, A)).toBe(true)
    expect(isNear({ lat: A.lat + 0.01, lng: A.lng }, A)).toBe(false)
  })
})
