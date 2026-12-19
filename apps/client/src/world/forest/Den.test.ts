import { Scene, Vector3 } from 'three'
import { it, expect } from 'vitest'
import { createDen, denX, denZ } from './Den'

it('rounds a trunk and keeps the wounded bear outside the old ten metre boundary', () => {
  const scene = new Scene()
  const trunk = denZ + 9
  const bear = createDen(
    scene,
    () => 0,
    () => {},
    (x, z, r) => Math.hypot(x - denX, z - trunk) > r,
  )
  const p = new Vector3(denX, 1.69, denZ)
  const tick = () => bear.update(p, 0.04, true, false, false, () => false)
  for (let i = 0; i < 55; i++) tick()
  const body = bear.target!
  p.z = denZ + 13
  expect(bear.hit(body, body.position, new Vector3())).toBe(true)
  for (let i = 0; i < 130; i++) {
    tick()
    expect(Math.hypot(body.position.x - denX, body.position.z - trunk)).toBeGreaterThan(0.65)
  }
  expect(body.visible).toBe(true)
  expect(bear.enemyHp).toBe(45)
  expect(body.position.z).toBeGreaterThan(trunk)
  bear.hit(body, body.position, new Vector3())
  for (let i = 0; i < 35; i++) tick()
  expect(body.visible).toBe(true)
  expect(bear.enemyHp).toBe(0)
})
