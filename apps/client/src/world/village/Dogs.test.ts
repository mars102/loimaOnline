import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { villageDogs } from './Dogs'
import { walkingHeight } from './terrain'

test('dogs react once per bus pass or approach and stay on the ground', () => {
  const play = vi.fn()
  const dogs = villageDogs(new T.Scene(), play)
  const camera = new T.PerspectiveCamera()
  camera.position.set(-48, 1.69, 27)
  const bus = new T.Vector3(-48, 0, 27)
  function advance() {
    for (let i = 0; i < 80; i++) dogs.update(0.05, camera, bus, false)
  }
  advance()
  expect(play).toHaveBeenCalledTimes(3)
  advance()
  expect(play).toHaveBeenCalledTimes(3)
  bus.x = -95
  advance()
  bus.x = -48
  advance()
  expect(play).toHaveBeenCalledTimes(6)
  camera.position.set(-57, -2.31, 81)
  advance()
  expect(play).toHaveBeenCalledTimes(9)
  for (const dog of dogs.group.children) {
    const { x, y, z } = dog.position
    expect(y).toBeCloseTo(walkingHeight(x, z))
  }
})
