import { describe, it, expect } from 'vitest'
import { isCabinExit, isQuestEntrance, trail } from './index'
describe('Winter quest', () => {
  it('starts inside the shelter only', () => {
    expect(isQuestEntrance(-10.1, 17.45)).toBe(true)
    expect(isQuestEntrance(-10.1, 19)).toBe(false)
    expect(isQuestEntrance(-8.5, 17.45)).toBe(false)
  })
  it('keeps spawn clear and the first stretch straight', () => {
    for (let z = 0; z >= -22; z--) expect(Math.abs(trail(z))).toBe(0)
  })
  it('exits through the rear doorway only', () => {
    expect(isCabinExit(0, 2.9)).toBe(true)
    expect(isCabinExit(1, 2.9)).toBe(false)
    expect(isCabinExit(0, 1.98)).toBe(false)
  })
})
