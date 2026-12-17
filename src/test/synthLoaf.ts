import type { PixelData } from '../domain/loafDetect'

export interface SynthOptions {
  width?: number
  height?: number
  cx?: number
  cy?: number
  length?: number
  thickness?: number
  angleDeg?: number
  loaf?: [number, number, number]
  /** Background colour or a function of pixel position. */
  background?: [number, number, number] | ((x: number, y: number) => [number, number, number])
  noise?: number
  /** Brightness multiplier across x, to mimic uneven lighting (e.g. 0.6 left to 1.2 right). */
  lighting?: [number, number]
  drawLoaf?: boolean
}

/** Deterministic pseudo-random in [0,1). */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

/** Render a capsule-shaped loaf onto a background as RGBA pixel data. */
export function synthLoaf(o: SynthOptions = {}): PixelData {
  const width = o.width ?? 200
  const height = o.height ?? 120
  const cx = o.cx ?? width / 2
  const cy = o.cy ?? height / 2
  const length = o.length ?? 140
  const thickness = o.thickness ?? 30
  const a = ((o.angleDeg ?? 0) * Math.PI) / 180
  const loaf = o.loaf ?? [214, 140, 50]
  const bg = o.background ?? [200, 170, 130]
  const rand = rng(7)
  const data = new Uint8ClampedArray(width * height * 4)
  const r = thickness / 2
  const halfStraight = Math.max(0, length / 2 - r)
  const ux = Math.cos(a)
  const uy = Math.sin(a)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = x - cx
      const dy = y - cy
      const t = dx * ux + dy * uy
      const s = -dx * uy + dy * ux
      const tt = Math.max(0, Math.abs(t) - halfStraight)
      const inside = o.drawLoaf !== false && Math.hypot(tt, s) <= r
      let [R, G, B] = inside ? loaf : typeof bg === 'function' ? bg(x, y) : bg
      if (o.lighting) {
        const k = o.lighting[0] + (o.lighting[1] - o.lighting[0]) * (x / width)
        R *= k
        G *= k
        B *= k
      }
      const n = o.noise ? (rand() - 0.5) * 2 * o.noise : 0
      const i = (y * width + x) * 4
      data[i] = R + n
      data[i + 1] = G + n
      data[i + 2] = B + n
      data[i + 3] = 255
    }
  return { width, height, data }
}
