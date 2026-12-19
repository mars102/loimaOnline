import { it, expect } from 'vitest'
import { AdaptiveQuality } from './Graphics'
it('adjusts only auto mode during sustained movement', () => {
  const quality = new AdaptiveQuality(true)
  for (let i = 0; i < 100; i++) quality.sample(60, false)
  expect(quality.resolve('auto')).toBe('normal')
  for (let i = 0; i < 50; i++) quality.sample(50, true)
  expect(quality.resolve('auto')).toBe('low')
  expect(quality.resolve('ultra')).toBe('ultra')
  for (let i = 0; i < 600; i++) quality.sample(16, true)
  expect(quality.resolve('auto')).toBe('normal')
})
