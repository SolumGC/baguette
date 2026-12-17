import { useEffect, useRef } from 'react'
import L from 'leaflet'
import type { LatLng } from './geo'

export interface MapSpawn {
  id: string
  lat: number
  lng: number
  glyph: string
  label: string
  rare: boolean
  locked: boolean
}

export interface HuntMapProps {
  user: LatLng
  spawns: MapSpawn[]
  selectedId: string | null
  route: LatLng[] | null
  onSelect: (id: string) => void
}

const userIcon = L.divIcon({
  className: 'hunt-user',
  html: '<span class="hunt-user__halo"></span><span class="hunt-user__dot"></span>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

function spawnIcon(s: MapSpawn, selected: boolean): L.DivIcon {
  const cls = ['hunt-pin', s.rare ? 'hunt-pin--rare' : '', selected ? 'hunt-pin--selected' : '', s.locked ? 'hunt-pin--locked' : '']
    .filter(Boolean)
    .join(' ')
  const label = s.rare ? '<span class="hunt-pin__label">Rare</span>' : ''
  const glyph = s.locked ? '🔒' : s.glyph
  return L.divIcon({
    className: 'hunt-pin-wrap',
    html: `${label}<span class="${cls}">${glyph}</span>`,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  })
}

export default function HuntMap({ user, spawns, selectedId, route, onSelect }: HuntMapProps) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const onSelectRef = useRef(onSelect)
  const centred = useRef(false)

  useEffect(() => {
    onSelectRef.current = onSelect
  })

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { zoomControl: false, attributionControl: true }).setView([user.lat, user.lng], 15)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => {
      m.remove()
      map.current = null
      layer.current = null
    }
    // The map is created once; position changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.clearLayers()
    if (route && route.length > 1) {
      L.polyline(
        route.map((p) => [p.lat, p.lng] as [number, number]),
        { color: '#f5b342', weight: 5, dashArray: '1 10', lineCap: 'round' },
      ).addTo(g)
    }
    L.marker([user.lat, user.lng], { icon: userIcon, interactive: false, zIndexOffset: 500 }).addTo(g)
    for (const s of spawns) {
      L.marker([s.lat, s.lng], { icon: spawnIcon(s, s.id === selectedId), keyboard: true, title: s.label, alt: s.label })
        .on('click', () => onSelectRef.current(s.id))
        .addTo(g)
    }
  }, [user, spawns, selectedId, route])

  useEffect(() => {
    // Re-centre on the user whenever they move (first fix, or demo teleport).
    if (map.current) {
      map.current.setView([user.lat, user.lng], centred.current ? map.current.getZoom() : 15)
      centred.current = true
    }
  }, [user])

  return <div ref={el} className="hunt-map" data-testid="hunt-map" />
}
