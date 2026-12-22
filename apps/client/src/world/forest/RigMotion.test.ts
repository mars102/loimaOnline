import { expect, it } from 'vitest'
import { rigMotion } from './RigMotion'
import type { RigState } from '../../stores/profile'
it('continues through uneven packets, caps prediction and resets on driver change', () => {
  const m = rigMotion()
  const push = (stamp: number, delay: number, driver = 'a') =>
    m.push(
      { driver, stamp, x: 0, z: -stamp * 0.01, speed: 10, yaw: 0 } as RigState,
      stamp,
      stamp + delay,
    )
  push(0, 0)
  let prev = 0
  for (let t = 0; t <= 1000; t += 10) {
    if (t % 200 === 0 && t) push(t, 0)
    if (t % 200 === 140) push(t - 60, 60)
    const z = m.sample(t, t)!.z
    if (t > 200) {
      expect(prev - z).toBeCloseTo(0.1, 3)
    }
    prev = z
  }
  expect(m.sample(2000, 2000)!.z).toBeCloseTo(-11.8)
  push(2100, 0, 'b')
  expect(m.sample(2100, 2100)!.z).toBe(-21)
})
