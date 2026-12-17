import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
    expect(screen.getByTestId('slice-done')).toHaveTextContent('All 9 slices cut')
    expect(screen.queryByText(/ here$/)).toBeNull()
    await userEvent.click(screen.getByText('Slice another'))
    expect(screen.getByText('Use sample baguette')).toBeInTheDocument()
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

  it('lets you type a loaf length (draft text, clamped on blur) and keeps cut progress', async () => {
    await open()
    await loadSample()
    await userEvent.click(screen.getByText('Cut 1 done, next'))
    await userEvent.click(screen.getByText('Cut 2 done, next'))
    const len = screen.getByLabelText('Loaf length (cm)')
    await userEvent.clear(len)
    await userEvent.type(len, '45')
    expect(len).toHaveValue('45')
    expect(screen.getByTestId('loaf-status')).toHaveTextContent('45 cm')
    expect(screen.getByTestId('progress')).toHaveTextContent('2 of 9 cuts')
    await userEvent.clear(len)
    await userEvent.type(len, '500')
    await userEvent.tab()
    expect(len).toHaveValue('100')
    await userEvent.clear(len)
    await userEvent.tab()
    expect(len).toHaveValue('100')
  })

  it('tapping the photo advances to the next cut', async () => {
    await open()
    await loadSample()
    await userEvent.click(screen.getByAltText('Your baguette'))
    expect(screen.getByText('Cut 2 here')).toBeInTheDocument()
  })

  it('drags a handle: maps css px to image px, clamps, and switches to manual', async () => {
    await open()
    await loadSample()
    const svg = screen.getByTestId('slice-overlay')
    svg.getBoundingClientRect = () =>
      ({ left: 100, top: 50, width: 400, height: 240, right: 500, bottom: 290, x: 100, y: 50, toJSON() {} }) as DOMRect
    const handle = screen.getByTestId('handle-end')
    const before = screen.getByTestId('cut-1').getAttribute('x1')
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 400, clientY: 150 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 300, clientY: 170 }) // 200,120 css = 180,108 img
    expect(screen.getByTestId('loaf-status')).toHaveTextContent('Drag the ends')
    expect(screen.getByTestId('cut-1').getAttribute('x1')).not.toBe(before)
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 9999, clientY: -500 })
    expect(handle.getAttribute('cx')).toBe(String(scene.width))
    expect(handle.getAttribute('cy')).toBe('0')
    fireEvent.pointerUp(handle, { pointerId: 1 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 300, clientY: 170 })
    expect(handle.getAttribute('cx')).toBe(String(scene.width))
  })

  it('handles are keyboard operable', async () => {
    await open()
    await loadSample()
    const h = screen.getByLabelText(/Loaf left end/)
    const x0 = Number(screen.getByTestId('handle-start').getAttribute('cx'))
    fireEvent.keyDown(h, { key: 'ArrowRight' })
    expect(Number(screen.getByTestId('handle-start').getAttribute('cx'))).toBeGreaterThan(x0)
    expect(createEvent.keyDown(h, { key: 'x' })).toBeTruthy()
  })
})
