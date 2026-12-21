import { describe, expect, it } from 'vitest'
import { reconcile, removeId, step, touch } from '../src/shared/mru'

describe('mru', () => {
  it('coloca a aba usada no começo', () => {
    expect(touch([1, 2, 3], 3)).toEqual([3, 1, 2])
    expect(touch([], 5)).toEqual([5])
  })
  it('remove e reconcilia', () => {
    expect(removeId([3, 1, 2], 1)).toEqual([3, 2])
    expect(reconcile([3, 9, 1], [1, 2, 3])).toEqual([3, 1, 2])
  })
  it('anda em volta', () => {
    expect(step(0, 3, 1)).toBe(1)
    expect(step(2, 3, 1)).toBe(0)
    expect(step(0, 3, -1)).toBe(2)
    expect(step(0, 0, 1)).toBe(0)
  })
})
