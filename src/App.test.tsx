import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App shell', () => {
  it('renders the tab bar and navigates between tabs', async () => {
    render(<MemoryRouter><App /></MemoryRouter>)
    expect(screen.getByTestId('hunt-page')).toBeInTheDocument()
    const tabs = [['Battle', 'battle-page'], ['Basket', 'basket-page']] as const
    for (const [tab, id] of tabs) {
      const link = screen.getByRole('link', { name: new RegExp(tab) })
      await userEvent.click(link)
      expect(screen.getByTestId(id)).toBeInTheDocument()
      expect(link).toHaveClass('tab--active')
    }
  })
  it('hides the tab bar on the full-screen Slice route; X leaves', async () => {
    render(<MemoryRouter initialEntries={['/slice']}><App /></MemoryRouter>)
    expect(screen.getByTestId('slice-page')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    await userEvent.click(screen.getByRole('link', { name: 'Close' }))
    expect(screen.getByTestId('hunt-page')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })
  it.each([['/premium', 'premium-page'], ['/victory', 'victory-page']])('routes %s', (path, id) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
    expect(screen.getByTestId(id)).toBeInTheDocument()
  })
})
