import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { synthLoaf } from '../test/synthLoaf'
import { SETTINGS_KEY } from '../features/slice/settings'

let scene = synthLoaf({ angleDeg: 12 })
vi.mock('../features/slice/imageData', () => ({
  loadLoafImage: vi.fn(async () => ({
    url: 'blob:test',
    pixels: scene,
    width: scene.width,
    height: scene.height,
    dispose: () => {},
  })),
}))

import SlicePage from './SlicePage'

const open = async () => {
  render(<MemoryRouter><SlicePage /></MemoryRouter>)
}
const loadSample = async () => {
  await userEvent.click(screen.getAllByText('Use sample baguette')[0])
  await screen.findByTestId('slice-overlay')
}

describe('SlicePage', () => {
  beforeEach(() => {
    localStorage.clear()
    scene = synthLoaf({ angleDeg: 12 })
  })

  it('starts with photo sources and a sample', async () => {
    await open()
    expect(screen.getByTestId('slice-page')).toBeInTheDocument()
    expect(screen.getByText('Take photo')).toBeInTheDocument()
    expect(screen.getByTestId('camera-input')).toHaveAttribute('capture', 'environment')
    expect(screen.getByTestId('camera-input')).toHaveAttribute('accept', 'image/*')
  })

  it('locks the loaf and shows 10 slices / 9 cuts / 3.0 cm by default', async () => {
    await open()
    await loadSample()
    expect(screen.getByTestId('loaf-status')).toHaveTextContent('Loaf locked · 30 cm')
    expect(screen.getByTestId('slice-count')).toHaveTextContent('10')
    expect(screen.getByTestId('thickness')).toHaveTextContent('3 cm')
    expect(screen.getByTestId('progress')).toHaveTextContent('0 of 9 cuts')
    expect(screen.getByText('Bruschetta')).toBeInTheDocument()
    expect(screen.getByText('Cut 1 here')).toBeInTheDocument()
    expect(document.querySelectorAll('[data-testid^="cut-"]')).toHaveLength(9)
  })

  it('steps through the cuts', async () => {
    await open()
    await loadSample()
    await userEvent.click(screen.getByText('Cut 1 done, next'))
    await userEvent.click(screen.getByText('Cut 2 done, next'))
    expect(screen.getByTestId('progress')).toHaveTextContent('2 of 9 cuts')
    expect(screen.getByText('Cut 3 here')).toBeInTheDocument()
    expect(screen.getByTestId('cut-3')).toHaveAttribute('data-state', 'current')
    expect(screen.getByTestId('cut-2')).toHaveAttribute('data-state', 'done')
    await userEvent.click(screen.getByText('Back'))
    expect(screen.getByTestId('progress')).toHaveTextContent('1 of 9 cuts')
    await userEvent.click(screen.getByLabelText('Fewer slices'))
    expect(screen.getByTestId('progress')).toHaveTextContent('0 of 8 cuts')
  })

  it('finishes after the last cut', async () => {
    await open()
    await loadSample()
    await userEvent.click(screen.getByLabelText('Fewer slices'))
    for (let i = 0; i < 8; i++) await userEvent.click(screen.getByText(/done, next/))
    expect(screen.getByText('All cut. Enjoy!')).toBeDisabled()
    expect(screen.queryByText(/ here$/)).toBeNull()
  })

  it('supports target thickness, end crust and saves settings', async () => {
    await open()
    await loadSample()
    await userEvent.click(screen.getByText('Target thickness'))
    fireEvent.change(screen.getByLabelText('Target thickness (cm)'), { target: { value: '2' } })
    expect(screen.getByTestId('slice-count')).toHaveTextContent('15')
    fireEvent.change(screen.getByLabelText('End crust to skip (cm)'), { target: { value: '2' } })
    expect(screen.getByTestId('slice-count')).toHaveTextContent('13')
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)!)
    expect(saved).toMatchObject({ mode: 'thickness', thicknessCm: 2, endCrustCm: 2 })
  })

  it('restores saved settings', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ slices: 6, lengthCm: 40 }))
    await open()
    await loadSample()
    expect(screen.getByTestId('slice-count')).toHaveTextContent('6')
    expect(screen.getByTestId('loaf-status')).toHaveTextContent('40 cm')
  })

  it('falls back to draggable handles when no loaf is found', async () => {
    scene = synthLoaf({ drawLoaf: false })
    await open()
    await loadSample()
    expect(screen.getByTestId('loaf-status')).toHaveTextContent('Drag the ends')
    expect(screen.getByText(/couldn.t find the loaf/i)).toBeInTheDocument()
    expect(screen.getByTestId('handle-start')).toBeInTheDocument()
    expect(screen.getByTestId('handle-end')).toBeInTheDocument()
    expect(document.querySelectorAll('[data-testid^="cut-"]')).toHaveLength(9)
  })

  it('warns when the loaf is partly off-frame', async () => {
    scene = synthLoaf({ cx: 170 })
    await open()
    await loadSample()
    await waitFor(() => expect(screen.getByTestId('loaf-status')).toHaveTextContent('off-frame'))
  })
})
