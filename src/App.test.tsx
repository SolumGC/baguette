import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App shell', () => {
  it('renders the tab bar and navigates between tabs', async () => {
    render(<MemoryRouter><App /></MemoryRouter>)
    expect(screen.getByTestId('hunt-page')).toBeInTheDocument()
    const tabs = [['Battle', 'battle-page'], ['Slice', 'slice-page'], ['Basket', 'basket-page']] as const
    for (const [tab, id] of tabs) {
      const link = screen.getByRole('link', { name: new RegExp(tab) })
      await userEvent.click(link)
      expect(screen.getByTestId(id)).toBeInTheDocument()
      expect(link).toHaveClass('tab--active')
    }
  })
  it.each([['/premium', 'premium-page'], ['/victory', 'victory-page']])('routes %s', (path, id) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
    expect(screen.getByTestId(id)).toBeInTheDocument()
  })
})
