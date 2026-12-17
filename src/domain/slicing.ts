export const MIN_SLICES = 2
export const MAX_SLICES = 30
export const DEFAULT_LENGTH_CM = 30

export interface Point {
  x: number
  y: number
}

export function clampSlices(n: number): number {
  if (!Number.isFinite(n)) return MIN_SLICES
  return Math.min(MAX_SLICES, Math.max(MIN_SLICES, Math.round(n)))
}

/** Usable length once crust ends are set aside (never below 0). */
export function usableLengthCm(lengthCm: number, endCrustCm = 0): number {
  return Math.max(0, lengthCm - 2 * Math.max(0, endCrustCm))
}

/** Thickness of each slice in cm. */
export function sliceThicknessCm(lengthCm: number, slices: number, endCrustCm = 0): number {
  return usableLengthCm(lengthCm, endCrustCm) / clampSlices(slices)
}

/** Slice count that best matches a target thickness (clamped to 2-30). */
export function slicesForThickness(lengthCm: number, thicknessCm: number, endCrustCm = 0): number {
  if (!(thicknessCm > 0)) return MIN_SLICES
  return clampSlices(usableLengthCm(lengthCm, endCrustCm) / thicknessCm)
}

/** Number of cuts needed for N slices. */
export function cutCount(slices: number): number {
  return clampSlices(slices) - 1
}

/** Distance of each of the N-1 cuts from the start of the loaf, in cm. */
export function cutPositionsCm(lengthCm: number, slices: number, endCrustCm = 0): number[] {
  const n = clampSlices(slices)
  const crust = Math.max(0, endCrustCm)
  const step = usableLengthCm(lengthCm, crust) / n
  return Array.from({ length: n - 1 }, (_, i) => crust + step * (i + 1))
}

/** Cut positions in pixels along a loaf spanning [startPx, endPx] (lengthCm long). */
export function cutPositionsPx(
  startPx: number,
  endPx: number,
  lengthCm: number,
  slices: number,
  endCrustCm = 0,
): number[] {
  if (lengthCm <= 0) return []
  const pxPerCm = (endPx - startPx) / lengthCm
  return cutPositionsCm(lengthCm, slices, endCrustCm).map((cm) => startPx + cm * pxPerCm)
}

/** Cut guide as a segment across the loaf, perpendicular to its long axis. */
export interface CutLine {
  index: number
  a: Point
  b: Point
}

export function cutLines(
  start: Point,
  end: Point,
  halfWidthPx: number,
  lengthCm: number,
  slices: number,
  endCrustCm = 0,
): CutLine[] {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const len = Math.hypot(dx, dy)
  if (len === 0 || lengthCm <= 0) return []
  const ux = dx / len
  const uy = dy / len
  const nx = -uy
  const ny = ux
  return cutPositionsPx(0, len, lengthCm, slices, endCrustCm).map((d, index) => {
    const cx = start.x + ux * d
    const cy = start.y + uy * d
    return {
      index,
      a: { x: cx + nx * halfWidthPx, y: cy + ny * halfWidthPx },
      b: { x: cx - nx * halfWidthPx, y: cy - ny * halfWidthPx },
    }
  })
}

const LUNCH_IDEAS: Array<[number, string]> = [
  [3, 'Garlic bread'],
  [5, 'Sandwich'],
  [8, 'Croque monsieur'],
  [12, 'Bruschetta'],
  [18, 'Crostini'],
  [30, 'Melba toast'],
]

/** A lunch idea for the slice count: few thick slices up to many thin ones (10 = bruschetta, per mockup). */
export function lunchIdea(slices: number): string {
  const n = clampSlices(slices)
  const found = LUNCH_IDEAS.find(([max]) => n <= max)
  return (found ?? LUNCH_IDEAS[LUNCH_IDEAS.length - 1])[1]
}
