import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HuntMap from './HuntMap'

const spawns = [
  { id: 'a', lat: 51.508, lng: -0.128, glyph: 'x', label: 'Alpha', rare: true, locked: false },
  { id: 'b', lat: 51.509, lng: -0.127, glyph: 'x', label: 'Beta (locked)', rare: false, locked: true },
  { id: 'c', lat: 51.507, lng: -0.129, glyph: 'x', label: 'Gamma', rare: false, locked: false },
]
const user = { lat: 51.5074, lng: -0.1278 }

describe('HuntMap', () => {
  it('renders a marker per spawn plus the user, with accessible titles', () => {
    const { container } = render(<HuntMap user={user} spawns={spawns} selectedId="a" route={null} onSelect={() => {}} />)
    expect(container.querySelectorAll('.leaflet-marker-icon')).toHaveLength(4)
    expect(container.querySelector('[title="Beta (locked)"]')).not.toBeNull()
    expect(container.querySelectorAll('.hunt-pin--selected')).toHaveLength(1)
    expect(container.querySelectorAll('path.leaflet-interactive')).toHaveLength(0)
  })

  it('draws the route and unmounts cleanly', () => {
    const route = [user, { lat: 51.508, lng: -0.1278 }, { lat: 51.508, lng: -0.128 }, spawns[0]]
    const { container, unmount } = render(<HuntMap user={user} spawns={spawns} selectedId={null} route={route} onSelect={() => {}} />)
    expect(container.querySelectorAll('path.leaflet-interactive')).toHaveLength(1)
    expect(() => unmount()).not.toThrow()
  })
})
