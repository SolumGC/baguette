import { useEffect, useRef, useState } from 'react'
import { DEFAULT_CENTRE } from '../../data/spawns'
import { haversineMetres, type LatLng } from './geo'

/** Mock spawns only exist around London; a real fix further away than this is ignored. */
const MAX_REAL_DISTANCE_M = 50000

export interface UserLocation {
  position: LatLng
  setPosition: (p: LatLng) => void
}

/** Browser geolocation, falling back to the default London centre when unavailable or denied. */
export function useUserLocation(): UserLocation {
  const [position, setPosition] = useState<LatLng>({ ...DEFAULT_CENTRE })
  const manual = useRef(false)

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        if (manual.current) return
        if (haversineMetres(p, DEFAULT_CENTRE) > MAX_REAL_DISTANCE_M) return
        setPosition(p)
      },
      () => {
        /* keep the default centre */
      },
      { timeout: 5000 },
    )
  }, [])

  return {
    position,
    setPosition: (p) => {
      manual.current = true
      setPosition(p)
    },
  }
}
