import type { PixelData } from '../../domain/loafDetect'

export interface LoafImage {
  /** URL to show in an <img>. */
  url: string
  /** Analysis-size pixels (long side capped for speed). */
  pixels: PixelData
  width: number
  height: number
  /** Release any object URL. */
  dispose: () => void
}

export const ANALYSIS_MAX_DIM = 360

function decode(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read that image'))
    img.src = url
  })
}

/**
 * Load a photo (File) or URL, downscale for analysis. Browser-only.
 * Relies on the browser applying EXIF orientation to both <img> and drawImage
 * (all current browsers), so display and analysis share one coordinate space.
 */
export async function loadLoafImage(source: File | string): Promise<LoafImage> {
  const isFile = typeof source !== 'string'
  const url = isFile ? URL.createObjectURL(source) : source
  try {
    const img = await decode(url)
    const natural = Math.max(img.naturalWidth, img.naturalHeight)
    const scale = Math.min(1, ANALYSIS_MAX_DIM / natural)
    const width = Math.max(8, Math.round(img.naturalWidth * scale))
    const height = Math.max(8, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas is not available')
    ctx.drawImage(img, 0, 0, width, height)
    const pixels = ctx.getImageData(0, 0, width, height)
    canvas.width = canvas.height = 0 // free the backing store promptly (Safari)
    return {
      url,
      pixels,
      width,
      height,
      dispose: () => {
        if (isFile) URL.revokeObjectURL(url)
      },
    }
  } catch (e) {
    if (isFile) URL.revokeObjectURL(url)
    throw e
  }
}
