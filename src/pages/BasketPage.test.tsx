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
  it('locks owned premium breads for free users and unlocks them for premium', () => {
    useGameStore.getState().addToBasket('seeded-rye')
    const { unmount } = r(<BasketPage />)
    const card = screen.getAllByTestId('bread-seeded-rye')[0]
    expect(card).toHaveAttribute('href', '/premium')
    unmount()
    useGameStore.getState().setPremium(true)
    r(<BasketPage />)
    expect(screen.getByTestId('bread-seeded-rye')).not.toHaveAttribute('href')
  })
  it('always links to premium, with Manage when premium', () => {
    const { unmount } = r(<BasketPage />)
    expect(screen.getByTestId('premium-link')).toHaveAttribute('href', '/premium')
    unmount()
    useGameStore.getState().setPremium(true)
    r(<BasketPage />)
    expect(screen.getByTestId('premium-link')).toHaveTextContent('Manage')
  })
  it('shows the trade note and the friend banner only with Bloomer', async () => {
    r(<BasketPage />)
    expect(screen.queryByTestId('friend-banner')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Trade/ }))
    expect(screen.getByRole('status')).toHaveTextContent('coming soon')
  })
  it('shows the friend banner with a real name once Bloomer is owned', () => {
    useGameStore.getState().addToBasket('bloomer')
    r(<BasketPage />)
    expect(screen.getByTestId('friend-banner')).toHaveTextContent('Jamie M. offers a Cornish Split for your Bloomer')
  })
  it('shows an empty state for a type with no breads', async () => {
    r(<BasketPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Soft' }))
    expect(screen.getByText('No soft breads yet.')).toBeInTheDocument()
  })
  it('hides upsell once premium', () => {
    useGameStore.getState().setPremium(true)
    r(<BasketPage />)
    expect(screen.queryByTestId('premium-upsell')).toBeNull()
  })
})

describe('PremiumPage', () => {
  it('turns premium on and off via the demo checkout', async () => {
    r(<PremiumPage />)
    expect(screen.getByTestId('premium-locked')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Start Premium/ }))
    expect(useGameStore.getState().isPremium).toBe(true)
    expect(screen.queryByTestId('premium-locked')).toBeNull()
    expect(screen.getByText(/Premium is ON/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Cancel Premium/ }))
    expect(useGameStore.getState().isPremium).toBe(false)
  })
})
