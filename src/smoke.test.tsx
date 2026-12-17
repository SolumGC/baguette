import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { synthLoaf } from './test/synthLoaf'

vi.mock('./features/hunt/HuntMap', () => ({
  default: (props: { spawns: { id: string }[]; onSelect: (id: string) => void }) => (
    <div data-testid="map-mock">
      {props.spawns.map((s) => (
        <button key={s.id} onClick={() => props.onSelect(s.id)}>{`pin-${s.id}`}</button>
      ))}
    </div>
  ),
}))

const scene = synthLoaf({ angleDeg: 12 })
vi.mock('./features/slice/imageData', () => ({
  loadLoafImage: vi.fn(async () => ({
    url: 'blob:test', pixels: scene, width: scene.width, height: scene.height, dispose: () => {},
  })),
}))

import App from './App'
import { useGameStore } from './store'

const renderApp = (path = '/') =>
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)

describe('cross-feature smoke', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().reset()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
  })
  afterEach(() => vi.restoreAllMocks())

  it('Hunt -> Battle win -> Victory code -> Basket shows the bread', async () => {
    renderApp()
    await userEvent.click(screen.getByText('pin-s1'))
    await userEvent.click(screen.getByRole('button', { name: 'Start route' }))
    await userEvent.click(screen.getByRole('button', { name: /I'm here, Battle!/ }))
    expect(await screen.findByText(/Battle at Crumb & Co\./)).toBeInTheDocument()

    for (let i = 0; i < 20 && !screen.queryByRole('button', { name: /show my claim code/i }); i++) {
      await userEvent.click(screen.getByRole('button', { name: /crust slam/i }))
    }
    await userEvent.click(screen.getByRole('button', { name: /show my claim code/i }))

    expect(await screen.findByText(/BGT-[A-Z0-9]{4}/)).toBeInTheDocument()
    expect(useGameStore.getState().lastVictory?.code).toMatch(/^BGT-/)

    await userEvent.click(screen.getByRole('link', { name: /Basket/ }))
    const grid = screen.getByTestId('bread-grid')
    expect(within(grid).getByText('Rustic Sourdough')).toBeInTheDocument()
    expect(screen.getByText(/2 of 14 breads found/)).toBeInTheDocument()
  })

  it('premium bread is locked, then unlocked through Premium', async () => {
    renderApp()
    await userEvent.click(screen.getByText('pin-s6'))
    expect(screen.getByText(/PREMIUM BREAD/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start route' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: /Basket/ }))
    await userEvent.click(screen.getByTestId('premium-link'))
    await userEvent.click(screen.getByRole('button', { name: /Start Premium \(demo\)/ }))
    expect(useGameStore.getState().isPremium).toBe(true)

    await userEvent.click(screen.getByRole('link', { name: /Hunt/ }))
    await userEvent.click(screen.getByText('pin-s6'))
    expect(screen.queryByText(/PREMIUM BREAD/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start route' })).toBeInTheDocument()
  })

  it('Slice with the sample image gives N-1 cuts', async () => {
    renderApp()
    await userEvent.click(screen.getByRole('link', { name: /Slice/ }))
    await userEvent.click(screen.getAllByText('Use sample baguette')[0])
    await screen.findByTestId('slice-overlay')
    expect(document.querySelectorAll('[data-testid^="cut-"]')).toHaveLength(9)
    await userEvent.click(screen.getByLabelText('Fewer slices'))
    expect(document.querySelectorAll('[data-testid^="cut-"]')).toHaveLength(8)
  })
})
