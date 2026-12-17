export interface LatLng {
  lat: number
  lng: number
}

const EARTH_RADIUS_M = 6371000
const METRES_PER_MILE = 1609.344
/** Average walking pace of about 4.8 km/h. */
export const WALK_METRES_PER_MIN = 80
/** Within this distance the player counts as being at the bakery. */
export const NEAR_METRES = 50

const rad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance in metres. */
export function haversineMetres(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function walkingMinutes(metres: number): number {
  return Math.max(1, Math.round(metres / WALK_METRES_PER_MIN))
}

/** Miles to one decimal place, e.g. "0.4 mi"; distances under 0.1 mi show as "<0.1 mi". */
export function formatMiles(metres: number): string {
  const miles = metres / METRES_PER_MILE
  if (miles < 0.1) return '<0.1 mi'
  return `${miles.toFixed(1)} mi`
}

export function isNear(a: LatLng, b: LatLng): boolean {
  return haversineMetres(a, b) <= NEAR_METRES
}

/**
 * A mock walking route: leaves the start heading along the north-south axis,
 * then a dog-leg east-west to the destination (like walking city blocks).
 */
export function routePoints(from: LatLng, to: LatLng): LatLng[] {
  const midLat = from.lat + (to.lat - from.lat) * 0.6
  return [from, { lat: midLat, lng: from.lng }, { lat: midLat, lng: to.lng }, to]
}

/** A point roughly `metres` north-west of the target, used by the demo "place me near" control. */
export function pointNear(target: LatLng, metres = 20): LatLng {
  const d = metres / Math.SQRT2
  const dLat = (d / EARTH_RADIUS_M) * (180 / Math.PI)
  const dLng = dLat / Math.cos(rad(target.lat))
  return { lat: target.lat + dLat, lng: target.lng - dLng }
}
