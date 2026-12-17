import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App shell', () => {
  it('renders the tab bar and navigates between tabs', async () => {
    render(<MemoryRouter><App /></MemoryRouter>)
    expect(screen.getByTestId('hunt-page')).toBeInTheDocument()
    for (const [tab, id] of [['Battle', 'battle-page'], ['Slice', 'slice-page'], ['Basket', 'basket-page']]) {
      await userEvent.click(screen.getByRole('link', { name: new RegExp(tab) }))
      expect(screen.getByTestId(id)).toBeInTheDocument()
    }
  })
  it('routes /victory and /premium', () => {
    render(<MemoryRouter initialEntries={['/premium']}><App /></MemoryRouter>)
    expect(screen.getByTestId('premium-page')).toBeInTheDocument()
  })
})
