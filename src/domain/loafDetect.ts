import type { Point } from './slicing'

/** Structural subset of the browser ImageData, so tests need no canvas. */
export interface PixelData {
  width: number
  height: number
  data: ArrayLike<number> // RGBA
}

export interface LoafDetection {
  centre: Point
  /** Ends of the long axis. */
  start: Point
  end: Point
  lengthPx: number
  /** Loaf width across the axis, px. */
  widthPx: number
  /** Long axis angle, radians. */
  angle: number
  bbox: { x: number; y: number; width: number; height: number }
  /** Fraction of the image covered by the loaf. */
  coverage: number
  /** True when the loaf touches the image edge at an end (partly off-frame). */
  clipped: boolean
  /** Which segmentation won. */
  method: 'background' | 'colour'
}

export interface DetectOptions {
  minCoverage?: number
  maxCoverage?: number
  /** Minimum length/width ratio for a baguette. */
  minElongation?: number
  /** Minimum fraction of the oriented bounding box the blob fills. */
  minFill?: number
}

const DEFAULTS: Required<DetectOptions> = {
  minCoverage: 0.02,
  maxCoverage: 0.85,
  minElongation: 1.8,
  minFill: 0.55,
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

type Plane = [number, number, number] // value = a + b*x + c*y

/** Solve 3x3 linear system by Cramer's rule; null if singular. */
function solve3(m: number[][], v: number[]): [number, number, number] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  const d = det(m)
  if (Math.abs(d) < 1e-9) return null
  const col = (k: number) => det(m.map((row, i) => row.map((x, j) => (j === k ? v[i] : x))))
  return [col(0) / d, col(1) / d, col(2) / d]
}

// Planes are fitted on raw pixel coordinates; conditioning is fine at the 360px analysis size.
function fitPlane(pts: Array<[number, number, number]>): Plane | null {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  const v = [0, 0, 0]
  for (const [x, y, z] of pts) {
    const f = [1, x, y]
    for (let i = 0; i < 3; i++) {
      v[i] += f[i] * z
      for (let j = 0; j < 3; j++) m[i][j] += f[i] * f[j]
    }
  }
  return solve3(m, v)
}

/**
 * Background colour model: a plane per channel fitted to the image border (so
 * uneven lighting is absorbed), refitted once without outlier border pixels
 * (loaf touching the edge). Falls back to the border median.
 */
export function backgroundModel(img: PixelData): (x: number, y: number) => [number, number, number] {
  const { width, height, data } = img
  const border: Array<[number, number]> = []
  for (let x = 0; x < width; x++) border.push([x, 0], [x, height - 1])
  for (let y = 1; y < height - 1; y++) border.push([0, y], [width - 1, y])
  const sample = (c: number) => border.map(([x, y]) => [x, y, data[(y * width + x) * 4 + c]] as [number, number, number])
  const planes: Plane[] = []
  for (let c = 0; c < 3; c++) {
    const pts = sample(c)
    const med = median(pts.map((p) => p[2]))
    let plane = fitPlane(pts) ?? ([med, 0, 0] as Plane)
    const keep = pts.filter(([x, y, z]) => Math.abs(z - (plane[0] + plane[1] * x + plane[2] * y)) < 40)
    if (keep.length > pts.length / 3) plane = fitPlane(keep) ?? plane
    planes.push(plane)
  }
  return (x, y) => [0, 1, 2].map((c) => planes[c][0] + planes[c][1] * x + planes[c][2] * y) as [number, number, number]
}

/** Background colour estimated at the image centre of the border model. */
export function estimateBackground(img: PixelData): [number, number, number] {
  return backgroundModel(img)(img.width / 2, img.height / 2)
}

/** Otsu threshold of a 0..255 histogram. */
export function otsu(hist: ArrayLike<number>, total: number): number {
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let wB = 0
  let sumB = 0
  let best = 0
  let bestVar = -1
  for (let t = 0; t < 256; t++) {
    wB += hist[t]
    if (wB === 0) continue
    const wF = total - wB
    if (wF === 0) break
    sumB += t * hist[t]
    const mB = sumB / wB
    const mF = (sum - sumB) / wF
    const v = wB * wF * (mB - mF) * (mB - mF)
    if (v > bestVar) {
      bestVar = v
      best = t
    }
  }
  return best
}

/** Pixels that differ from the border colour; threshold chosen per image by Otsu (clamped 30-110). */
export function backgroundMask(img: PixelData): Uint8Array {
  const { width, height, data } = img
  const bgAt = backgroundModel(img)
  const n = width * height
  const dist = new Float32Array(n)
  const hist = new Uint32Array(256)
  for (let p = 0; p < n; p++) {
    const i = p * 4
    const [br, bg, bb] = bgAt(p % width, Math.floor(p / width))
    const d = Math.hypot(data[i] - br, data[i + 1] - bg, data[i + 2] - bb)
    dist[p] = data[i + 3] < 128 ? 0 : d
    hist[Math.min(255, Math.round(dist[p]))]++
  }
  const threshold = Math.min(110, Math.max(30, otsu(hist, n)))
  const mask = new Uint8Array(n)
  for (let p = 0; p < n; p++) if (dist[p] > threshold) mask[p] = 1
  return mask
}

/** Pixels with a baked-bread hue (golden to brown), robust to uneven lighting. */
export function colourMask(img: PixelData): Uint8Array {
  const { width, height, data } = img
  const mask = new Uint8Array(width * height)
  for (let p = 0; p < mask.length; p++) {
    const i = p * 4
    const r = data[i] / 255
    const g = data[i + 1] / 255
    const b = data[i + 2] / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const d = max - min
    if (max < 0.2 || d === 0) continue
    const s = d / max
    let h: number
    if (max === r) h = ((g - b) / d + 6) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h >= 12 && h <= 50 && s >= 0.3 && max <= 0.99) mask[p] = 1
  }
  return mask
}

function erode(mask: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(mask.length)
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x
      if (
        mask[p] && mask[p - 1] && mask[p + 1] && mask[p - w] && mask[p + w] &&
        mask[p - w - 1] && mask[p - w + 1] && mask[p + w - 1] && mask[p + w + 1]
      )
        out[p] = 1
    }
  return out
}

function dilate(mask: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      if (!mask[p]) continue
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          const yy = y + dy
          if (xx >= 0 && xx < w && yy >= 0 && yy < h) out[yy * w + xx] = 1
        }
    }
  return out
}

/** Morphological opening: removes specks and thin background texture. */
export function open(mask: Uint8Array, w: number, h: number): Uint8Array {
  return dilate(erode(mask, w, h), w, h)
}

/** Pixel indices of the largest 4-connected component of the mask, or null. */
export function largestComponent(mask: Uint8Array, width: number, height: number): number[] | null {
  const seen = new Uint8Array(mask.length)
  let best: number[] | null = null
  const stack: number[] = []
  const visit = (q: number) => {
    if (mask[q] && !seen[q]) {
      seen[q] = 1
      stack.push(q)
    }
  }
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue
    const comp: number[] = []
    visit(s)
    while (stack.length) {
      const p = stack.pop() as number
      comp.push(p)
      const x = p % width
      const y = (p - x) / width
      if (x > 0) visit(p - 1)
      if (x < width - 1) visit(p + 1)
      if (y > 0) visit(p - width)
      if (y < height - 1) visit(p + width)
    }
    if (!best || comp.length > best.length) best = comp
  }
  return best
}

interface Candidate {
  detection: LoafDetection
  score: number
}

function analyse(
  comp: number[],
  width: number,
  height: number,
  method: LoafDetection['method'],
  o: Required<DetectOptions>,
): Candidate | null {
  const coverage = comp.length / (width * height)
  if (coverage < o.minCoverage || coverage > o.maxCoverage) return null
  let sx = 0
  let sy = 0
  let minX = width
  let minY = height
  let maxX = 0
  let maxY = 0
  for (const p of comp) {
    const x = p % width
    const y = (p - x) / width
    sx += x
    sy += y
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const n = comp.length
  const cx = sx / n
  const cy = sy / n
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (const p of comp) {
    const x = (p % width) - cx
    const y = Math.floor(p / width) - cy
    sxx += x * x
    syy += y * y
    sxy += x * y
  }
  let angle = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const ux = Math.cos(angle)
  const uy = Math.sin(angle)
  let minT = Infinity
  let maxT = -Infinity
  let minS = Infinity
  let maxS = -Infinity
  for (const p of comp) {
    const x = (p % width) - cx
    const y = Math.floor(p / width) - cy
    const t = x * ux + y * uy
    const s = -x * uy + y * ux
    if (t < minT) minT = t
    if (t > maxT) maxT = t
    if (s < minS) minS = s
    if (s > maxS) maxS = s
  }
  const lengthPx = maxT - minT + 1
  const widthPx = maxS - minS + 1
  const elongation = lengthPx / widthPx
  const fill = n / (lengthPx * widthPx)
  if (elongation < o.minElongation || fill < o.minFill) return null

  const midT = (minT + maxT) / 2
  const midS = (minS + maxS) / 2
  const ccx = cx + ux * midT - uy * midS
  const ccy = cy + uy * midT + ux * midS
  const half = lengthPx / 2
  let start: Point = { x: ccx - ux * half, y: ccy - uy * half }
  let end: Point = { x: ccx + ux * half, y: ccy + uy * half }
  // Normalise direction to left-to-right (or top-to-bottom when vertical).
  if (end.x < start.x || (end.x === start.x && end.y < start.y)) {
    ;[start, end] = [end, start]
    angle += Math.PI
  }
  const nearEdge = (p: Point) =>
    p.x <= 2 || p.y <= 2 || p.x >= width - 3 || p.y >= height - 3
  // Blob pixels on the frame edge catch oblique and side clipping that the end points miss.
  let onBorder = 0
  for (const p of comp) {
    const x = p % width
    const y = (p - x) / width
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) onBorder++
  }
  const clipped = nearEdge(start) || nearEdge(end) || onBorder >= Math.max(4, 0.15 * widthPx)
  const detection: LoafDetection = {
    centre: { x: ccx, y: ccy },
    start,
    end,
    lengthPx,
    widthPx,
    angle,
    bbox: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
    coverage,
    clipped,
    method,
  }
  return { detection, score: fill * Math.min(elongation, 6) * Math.sqrt(coverage) }
}

/**
 * Find the loaf. Two segmentations compete (difference from border colour, and
 * baked-bread colour); the blob that is most loaf-shaped (long, filled, large) wins.
 * Returns null when nothing loaf-shaped is found.
 */
export function detectLoaf(img: PixelData, options: DetectOptions = {}): LoafDetection | null {
  const o = { ...DEFAULTS, ...options }
  const { width, height } = img
  if (width < 8 || height < 8) return null
  const masks: Array<[LoafDetection['method'], Uint8Array]> = [
    ['background', backgroundMask(img)],
    ['colour', colourMask(img)],
  ]
  let best: Candidate | null = null
  for (const [method, raw] of masks) {
    const comp = largestComponent(open(raw, width, height), width, height)
    if (!comp) continue
    const c = analyse(comp, width, height, method, o)
    if (c && (!best || c.score > best.score)) best = c
  }
  if (!best) return null
  return best.detection
}
