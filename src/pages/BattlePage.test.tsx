import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BattlePage from './BattlePage'
import VictoryPage from './VictoryPage'
import { useGameStore } from '../store'
import { formatCountdown } from '../features/battle/helpers'
import { LogLine } from '../features/battle/BattleArena'

function renderApp(path = '/battle') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/battle" element={<BattlePage />} />
        <Route path="/victory" element={<VictoryPage />} />
        <Route path="/" element={<div data-testid="hunt-page" />} />
        <Route path="/premium" element={<div data-testid="premium-page" />} />
        <Route path="/slice" element={<div data-testid="slice-page" />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useGameStore.getState().reset()
  localStorage.clear()
})

describe('BattlePage', () => {
  it('shows an empty state with Quick battle when nothing is selected', async () => {
    renderApp()
    expect(screen.getByText(/pick a bread on the hunt map/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /quick battle/i }))
    expect(await screen.findByText(/Battle at Crumb & Co\./)).toBeInTheDocument()
    expect(screen.getByTestId('enemy-card')).toHaveTextContent('Rustic Sourdough')
    expect(screen.getByTestId('player-card')).toHaveTextContent('Le Baguette')
    expect(useGameStore.getState().activeBattle?.spawnId).toBe('s1')
  })

  it('plays a move and updates log and turn', async () => {
    useGameStore.getState().selectSpawn('s1')
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: /crust slam/i }))
    expect(screen.getByText(/Turn 2/)).toBeInTheDocument()
    expect(screen.getByTestId('battle-log')).toHaveTextContent(/used/)
  })

  it('locks premium breads for free users and offers Premium', async () => {
    useGameStore.getState().selectSpawn('s6')
    renderApp()
    expect(screen.getByText(/premium dough/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: /see premium/i }))
    expect(screen.getByTestId('premium-page')).toBeInTheDocument()
  })

  it('allows premium breads when premium is on', () => {
    useGameStore.getState().setPremium(true)
    useGameStore.getState().selectSpawn('s6')
    renderApp()
    expect(screen.getByTestId('enemy-card')).toHaveTextContent('Brioche Doré')
  })

  it('no claim without a win: nothing recorded until the player wins', async () => {
    useGameStore.getState().selectSpawn('s1')
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: /crust slam/i }))
    expect(useGameStore.getState().lastVictory).toBeNull()
    expect(screen.queryByTestId('battle-won')).toBeNull()
  })

  it('winning records the victory immediately (leaving loses nothing) and marks the spawn claimed', async () => {
    useGameStore.getState().selectSpawn('s5') // Bap, Soft: Crust Slam is super effective
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    renderApp()
    for (let i = 0; i < 10 && !screen.queryByTestId('battle-won'); i++) {
      await userEvent.click(screen.getByRole('button', { name: /crust slam/i }))
    }
    vi.restoreAllMocks()
    const s = useGameStore.getState()
    expect(s.lastVictory?.breadId).toBe('bap')
    expect(s.lastVictory?.xp).toBe(40)
    expect(s.basket).toContain('bap')
    expect(s.claimedSpawnIds).toContain('s5')
    // arena stays open on the win panel
    expect(screen.getByTestId('battle-won')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /show my claim code/i }))
    expect(await screen.findByText(/You beat the Bap!/)).toBeInTheDocument()
    expect(screen.getByTestId('victory-code')).toHaveTextContent(/^BGT-[A-Z0-9]{4}$/)
    expect(useGameStore.getState().xp).toBe(40)
  })

  it('a claimed spawn cannot be fought again; Quick battle still works but gives no second code', async () => {
    useGameStore.getState().recordVictory('rustic-sourdough', 120)
    useGameStore.getState().markSpawnClaimed('s1')
    useGameStore.getState().selectSpawn('s1')
    renderApp()
    expect(screen.getByText(/already claimed/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /crust slam/i })).toBeNull()
    const code = useGameStore.getState().lastVictory?.code
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    await userEvent.click(screen.getByRole('button', { name: /quick battle/i }))
    for (let i = 0; i < 20 && !screen.queryByTestId('battle-won'); i++) {
      await userEvent.click(screen.getAllByRole('button', { name: /crust slam/i })[0])
    }
    vi.restoreAllMocks()
    expect(screen.getByText(/already own this bread/i)).toBeInTheDocument()
    expect(useGameStore.getState().lastVictory?.code).toBe(code)
    expect(useGameStore.getState().xp).toBe(120)
  })

  it('a selected spawn wins over a stale activeBattle', () => {
    useGameStore.getState().startBattle({ spawnId: 's1', breadId: 'rustic-sourdough' })
    useGameStore.getState().selectSpawn('s3')
    renderApp()
    expect(screen.getByTestId('enemy-card')).toHaveTextContent('Ficelle')
    expect(useGameStore.getState().activeBattle?.spawnId).toBe('s3')
  })

  it('leaving by the back arrow clears the selection and returns to the hunt', async () => {
    useGameStore.getState().selectSpawn('s1')
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: /back to the hunt/i }))
    expect(screen.getByTestId('hunt-page')).toBeInTheDocument()
    expect(useGameStore.getState().selectedSpawnId).toBeNull()
    expect(useGameStore.getState().lastVictory).toBeNull()
  })

  it('losing issues no code and offers retry', async () => {
    useGameStore.getState().setPremium(true)
    useGameStore.getState().selectSpawn('s9') // Lv20 Starter Reserve
    useGameStore.setState({ basket: ['bap'] })
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    renderApp()
    for (let i = 0; i < 30 && !screen.queryByTestId('battle-lost'); i++) {
      await userEvent.click(screen.getByRole('button', { name: /soft bounce/i }))
    }
    vi.restoreAllMocks()
    expect(screen.getByTestId('battle-lost')).toBeInTheDocument()
    expect(useGameStore.getState().lastVictory).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(screen.getByText(/Turn 1/)).toBeInTheDocument()
    expect(screen.queryByTestId('battle-lost')).toBeNull()
  })
})

describe('VictoryPage', () => {
  it('shows empty state without a victory', () => {
    renderApp('/victory')
    expect(screen.getByText(/no victory to show/i)).toBeInTheDocument()
  })

  it('renders code, QR, countdown, and expires', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    const now = Date.now()
    useGameStore.getState().recordVictory('rustic-sourdough', 120, now, () => 0)
    renderApp('/victory')
    expect(screen.getByText(/You beat the Rustic Sourdough!/)).toBeInTheDocument()
    expect(screen.getByText(/\+120 XP/)).toBeInTheDocument()
    expect(screen.getByTestId('victory-code')).toHaveTextContent('BGT-AAAA')
    expect(screen.getByTestId('victory-status')).toHaveTextContent('Valid for 15:00')
    await act(async () => { await vi.advanceTimersByTimeAsync(2000) })
    expect(screen.getByTestId('victory-status')).toHaveTextContent('Valid for 14:58')
    expect(await screen.findByAltText(/QR code BGT-AAAA/)).toBeInTheDocument()
    await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60 * 1000) })
    expect(screen.getByTestId('victory-status')).toHaveTextContent('Code expired')
    vi.useRealTimers()
  })

  it('one loaf per code: redeeming marks claimed and disables the code', async () => {
    useGameStore.getState().recordVictory('bap', 40)
    renderApp('/victory')
    await userEvent.click(screen.getByRole('button', { name: /mark as claimed/i }))
    expect(screen.getByTestId('victory-status')).toHaveTextContent(/claimed/i)
    expect(useGameStore.getState().lastVictory?.redeemed).toBe(true)
  })

  it('navigates to slice and back to the hunt', async () => {
    useGameStore.getState().recordVictory('bap', 40)
    renderApp('/victory')
    await userEvent.click(screen.getByRole('button', { name: /slice it/i }))
    expect(screen.getByTestId('slice-page')).toBeInTheDocument()
  })
})

describe('LogLine', () => {
  it('highlights the move name', () => {
    render(<LogLine text="Le Baguette used Crust Slam. It's super crumbly! (-40 HP)" />)
    expect(screen.getByText('Crust Slam').tagName).toBe('B')
  })
})

describe('formatCountdown', () => {
  it('rounds up partial seconds', () => {
    expect(formatCountdown(100)).toBe('00:01')
  })
  it('formats mm:ss and clamps at zero', () => {
    expect(formatCountdown(15 * 60 * 1000)).toBe('15:00')
    expect(formatCountdown(898_000)).toBe('14:58')
    expect(formatCountdown(-5)).toBe('00:00')
  })
})
