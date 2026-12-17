import { describe, expect, it } from 'vitest'
import { detectLoaf, largestComponent, otsu } from './loafDetect'
import { synthLoaf } from '../test/synthLoaf'

const deg = (r: number) => (r * 180) / Math.PI
/** Axis angle modulo 180 in degrees, folded to (-90, 90]. */
const axisDeg = (r: number) => ((((deg(r) + 90) % 180) + 180) % 180) - 90

describe('detectLoaf', () => {
  it('finds a horizontal loaf on a plain background', () => {
    const d = detectLoaf(synthLoaf())
    expect(d).not.toBeNull()
    expect(d!.lengthPx).toBeGreaterThan(130)
    expect(d!.lengthPx).toBeLessThan(150)
    expect(d!.widthPx).toBeGreaterThan(26)
    expect(d!.widthPx).toBeLessThan(36)
    expect(axisDeg(d!.angle)).toBeCloseTo(0, 0)
    expect(d!.start.x).toBeLessThan(d!.end.x)
    expect(d!.clipped).toBe(false)
  })

  it.each([-40, -20, 15, 30, 60, 90])('follows the long axis at %i degrees', (angleDeg) => {
    const d = detectLoaf(synthLoaf({ width: 240, height: 240, length: 160, thickness: 32, angleDeg }))
    expect(d).not.toBeNull()
    const diff = Math.abs(axisDeg(d!.angle) - axisDeg((angleDeg * Math.PI) / 180))
    expect(Math.min(diff, 180 - diff)).toBeLessThan(3)
    expect(d!.lengthPx).toBeGreaterThan(150)
    expect(d!.lengthPx).toBeLessThan(170)
    expect(d!.centre.x).toBeCloseTo(120, 0)
  })

  it('copes with uneven lighting and sensor noise', () => {
    const d = detectLoaf(synthLoaf({ lighting: [0.55, 1.15], noise: 14, angleDeg: 10 }))
    expect(d).not.toBeNull()
    expect(d!.lengthPx).toBeGreaterThan(120)
    expect(d!.lengthPx).toBeLessThan(155)
  })

  it('copes with a busy striped background (colour model wins)', () => {
    const d = detectLoaf(
      synthLoaf({
        angleDeg: 20,
        noise: 6,
        background: (x, y) => {
          const stripe = (Math.floor(x / 9) + Math.floor(y / 9)) % 2
          return stripe ? [235, 232, 225] : [60, 70, 90]
        },
      }),
    )
    expect(d).not.toBeNull()
    expect(d!.method).toBe('colour')
    expect(d!.lengthPx).toBeGreaterThan(125)
    expect(d!.lengthPx).toBeLessThan(150)
    expect(Math.abs(axisDeg(d!.angle) - 20)).toBeLessThan(4)
  })

  it('handles a light loaf on a dark table', () => {
    const d = detectLoaf(synthLoaf({ background: [30, 25, 35], loaf: [230, 190, 120] }))
    expect(d).not.toBeNull()
    expect(d!.lengthPx).toBeGreaterThan(130)
  })

  it('flags a loaf running off-frame and clamps to the visible part', () => {
    const d = detectLoaf(synthLoaf({ cx: 170, length: 140 }))
    expect(d).not.toBeNull()
    expect(d!.clipped).toBe(true)
    expect(d!.end.x).toBeLessThanOrEqual(200)
    expect(d!.lengthPx).toBeLessThan(140)
  })

  it('returns null for an empty table', () => {
    expect(detectLoaf(synthLoaf({ drawLoaf: false, noise: 5 }))).toBeNull()
  })

  it('returns null for a round object (not loaf-shaped)', () => {
    expect(detectLoaf(synthLoaf({ length: 50, thickness: 50 }))).toBeNull()
  })

  it('returns null for a tiny speck and for tiny images', () => {
    expect(detectLoaf(synthLoaf({ length: 14, thickness: 5 }))).toBeNull()
    expect(detectLoaf({ width: 2, height: 2, data: new Uint8ClampedArray(16) })).toBeNull()
  })

  it('ignores a small distractor and picks the loaf', () => {
    const img = synthLoaf({ cy: 80 })
    for (let y = 8; y < 20; y++)
      for (let x = 10; x < 22; x++) {
        const i = (y * img.width + x) * 4
        const data = img.data as Uint8ClampedArray
        data[i] = 20
        data[i + 1] = 20
        data[i + 2] = 20
      }
    const d = detectLoaf(img)
    expect(d).not.toBeNull()
    expect(d!.centre.y).toBeGreaterThan(60)
  })
})

describe('detectLoaf on harder scenes', () => {
  const wood = (x: number, y: number): [number, number, number] => {
    const grain = Math.sin(y * 0.9 + Math.sin(x * 0.05) * 3) * 12
    return [150 + grain, 100 + grain * 0.7, 62 + grain * 0.4]
  }
  it('finds a loaf on a wood table whose hue matches bread', () => {
    const d = detectLoaf(synthLoaf({ background: wood, loaf: [225, 160, 70], noise: 6, angleDeg: -12 }))
    expect(d).not.toBeNull()
    expect(d!.lengthPx).toBeGreaterThan(125)
    expect(d!.lengthPx).toBeLessThan(150)
  })
  it('finds a loaf on a wood table with uneven lighting', () => {
    const d = detectLoaf(synthLoaf({ background: wood, loaf: [225, 160, 70], lighting: [0.7, 1.1], angleDeg: 25 }))
    expect(d).not.toBeNull()
    expect(d!.widthPx).toBeLessThan(40)
  })
  it('does not call a plain wood table a loaf', () => {
    expect(detectLoaf(synthLoaf({ background: wood, drawLoaf: false }))).toBeNull()
  })
  it('handles a portrait image', () => {
    const d = detectLoaf(synthLoaf({ width: 120, height: 220, length: 170, thickness: 30, angleDeg: 80 }))
    expect(d).not.toBeNull()
    expect(d!.lengthPx).toBeGreaterThan(160)
  })
  it('flags oblique clipping at the frame side', () => {
    const d = detectLoaf(synthLoaf({ width: 200, height: 200, cx: 40, cy: 60, length: 170, thickness: 34, angleDeg: 35 }))
    expect(d).not.toBeNull()
    expect(d!.clipped).toBe(true)
  })
  it('does not flag a loaf comfortably inside the frame', () => {
    expect(detectLoaf(synthLoaf({ angleDeg: 20 }))!.clipped).toBe(false)
  })
})

describe('helpers', () => {
  it('otsu splits a bimodal histogram', () => {
    const h = new Uint32Array(256)
    h[20] = 100
    h[200] = 100
    const t = otsu(h, 200)
    expect(t).toBeGreaterThanOrEqual(20)
    expect(t).toBeLessThan(200)
  })
  it('largestComponent picks the biggest blob', () => {
    const m = new Uint8Array(5 * 5)
    ;[0, 1, 5].forEach((i) => (m[i] = 1))
    ;[18, 19, 23, 24, 13].forEach((i) => (m[i] = 1))
    expect(largestComponent(m, 5, 5)).toHaveLength(5)
    expect(largestComponent(new Uint8Array(25), 5, 5)).toBeNull()
  })
})
