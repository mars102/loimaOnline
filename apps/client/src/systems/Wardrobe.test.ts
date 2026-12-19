import { test, expect } from 'vitest'
import { Hunt } from './Hunt'
test('clothes can be worn again without taking quest money', () => {
  const hunt = new Hunt()
  expect(hunt.dress('Шуба')).toBe(true)
  expect(hunt.worn.has('Шуба')).toBe(true)
  expect(hunt.dress('Варежки')).toBe(false)
  hunt.dress('Шуба')
  expect(hunt.worn.size).toBe(0)
  hunt.dress('Шуба')
  expect(hunt.balance).toBe(350)
  expect(hunt.buy()).toBe(true)
})
