import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HuntPage from './HuntPage'
import { useGameStore } from '../store'

vi.mock('../features/hunt/HuntMap', () => ({
  default: (props: {
    spawns: { id: string; locked: boolean }[]
    route: unknown[] | null
    onSelect: (id: string) => void
  }) => (
    <div data-testid="map-mock" data-route={props.route ? props.route.length : 0}>
      {props.spawns.map((s) => (
        <button key={s.id} onClick={() => props.onSelect(s.id)}>{`pin-${s.id}`}</button>
      ))}
    </div>
  ),
}))

function renderHunt() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HuntPage />} />
        <Route path="/battle" element={<div data-testid="battle-page" />} />
        <Route path="/premium" element={<div data-testid="premium-page" />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('HuntPage', () => {
  beforeEach(() => {
    useGameStore.getState().reset()
  })

  it('shows the nearest unlocked bread and the breads counter', () => {
    renderHunt()
    expect(screen.getByTestId('bread-count')).toHaveTextContent('1 breads')
    expect(screen.getByText('WILD BREAD SPOTTED')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start route' })).toBeInTheDocument()
  })

  it('shows details for a tapped bread, then draws the route', async () => {
    renderHunt()
    await userEvent.click(screen.getByText('pin-s1'))
    expect(screen.getByRole('heading', { name: 'Rustic Sourdough' })).toBeInTheDocument()
    expect(screen.getByText(/Crumb & Co\./)).toBeInTheDocument()
    expect(screen.getByTestId('map-mock')).toHaveAttribute('data-route', '0')
    await userEvent.click(screen.getByRole('button', { name: 'Start route' }))
    expect(screen.getByTestId('map-mock')).toHaveAttribute('data-route', '4')
    expect(screen.getByRole('button', { name: /I'm here, Battle!/ })).toBeInTheDocument()
  })

  it('toggles the info panel', async () => {
    renderHunt()
    await userEvent.click(screen.getByText('pin-s1'))
    await userEvent.click(screen.getByRole('button', { name: 'Bread info' }))
    expect(screen.getByTestId('hunt-info')).toHaveTextContent('Rare')
    await userEvent.click(screen.getByRole('button', { name: 'Bread info' }))
    expect(screen.queryByTestId('hunt-info')).not.toBeInTheDocument()
  })

  it('battle button selects the spawn and navigates to /battle', async () => {
    renderHunt()
    await userEvent.click(screen.getByText('pin-s2'))
    await userEvent.click(screen.getByRole('button', { name: 'Start route' }))
    await userEvent.click(screen.getByRole('button', { name: /I'm here, Battle!/ }))
    expect(useGameStore.getState().selectedSpawnId).toBe('s2')
    expect(screen.getByTestId('battle-page')).toBeInTheDocument()
  })

  it('demo control places the user near the bread, offering Battle without a route', async () => {
    renderHunt()
    await userEvent.click(screen.getByText('pin-s1'))
    expect(screen.queryByRole('button', { name: /Battle/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /place me near/ }))
    expect(screen.getByRole('button', { name: /I'm here, Battle!/ })).toBeInTheDocument()
    expect(screen.getByText(/<0.1 mi/)).toBeInTheDocument()
  })

  it('locks premium breads for free users and links to /premium', async () => {
    renderHunt()
    await userEvent.click(screen.getByText('pin-s6'))
    expect(screen.getByText('PREMIUM BREAD')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start route' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Unlock with Premium' }))
    expect(screen.getByTestId('premium-page')).toBeInTheDocument()
  })

  it('unlocks premium breads when Premium is on', async () => {
    useGameStore.getState().setPremium(true)
    renderHunt()
    await userEvent.click(screen.getByText('pin-s6'))
    expect(screen.getByText('WILD BREAD SPOTTED')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start route' })).toBeInTheDocument()
  })
})
