import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import BasketPage from './BasketPage'
import PremiumPage from './PremiumPage'
import { useGameStore } from '../store'

const r = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)

beforeEach(() => useGameStore.getState().reset())

describe('BasketPage', () => {
  it('loads the demo basket and filters by type', async () => {
    r(<BasketPage />)
    expect(screen.getByText('1 of 14 breads found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Load demo basket' }))
    expect(screen.getByText('6 of 14 breads found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Long' }))
    const grid = screen.getByTestId('bread-grid')
    expect(within(grid).getByText('Ficelle')).toBeInTheDocument()
    expect(within(grid).queryByText('Bap')).toBeNull()
  })
  it('shows premium upsell when free', () => {
    r(<BasketPage />)
    expect(screen.getByTestId('premium-upsell')).toBeInTheDocument()
  })
  it('hides upsell once premium', () => {
    useGameStore.getState().setPremium(true)
    r(<BasketPage />)
    expect(screen.queryByTestId('premium-upsell')).toBeNull()
  })
})

describe('PremiumPage', () => {
  it('toggles premium via checkout and demo toggle', async () => {
    r(<PremiumPage />)
    expect(screen.getByTestId('premium-locked')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Start Premium/ }))
    expect(useGameStore.getState().isPremium).toBe(true)
    expect(screen.queryByTestId('premium-locked')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Toggle premium/ }))
    expect(useGameStore.getState().isPremium).toBe(false)
  })
})
