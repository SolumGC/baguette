import { isBreadLocked } from './premium'

describe('isBreadLocked', () => {
  it('locks premium breads for free users only', () => {
    expect(isBreadLocked({ premium: true }, false)).toBe(true)
    expect(isBreadLocked({ premium: true }, true)).toBe(false)
    expect(isBreadLocked({ premium: false }, false)).toBe(false)
  })
})
