import { afterEach, expect, it, vi } from 'vitest'
import { PerspectiveCamera } from 'three'
import { trail } from '@loima/shared'
import { createForest } from './ForestScene'

afterEach(() => vi.unstubAllGlobals())

it('drives the trail, plays the greeting and returns via the rear door', () => {
  const play = vi.fn(async () => {})
  const pause = vi.fn()
  vi.stubGlobal(
    'Audio',
    class {
      play = play
      pause = pause
    },
  )
  const context = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'createRadialGradient' ? () => ({ addColorStop: vi.fn() }) : () => undefined,
    },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const forest = createForest(false, 'test.wav')
  const camera = new PerspectiveCamera()
  const p = camera.position
  forest.reset(camera)
  let state = forest.update(camera, 0, 0, 0, 0, 0, true)
  expect(state.riding).toBe(true)
  for (let i = 0; i < 1100 && p.z > -78; i++) {
    state = forest.update(camera, Math.atan2(p.x - trail(p.z - 1), 1), 0, 0.65, 0, 0.02, false)
  }
  expect(p.z).toBeLessThan(-77)
  state = forest.update(camera, state.yaw, 0, 0, 0, 0, true)
  for (let i = 0; i < 90 && state.label !== 'E · Войти'; i++)
    state = forest.update(camera, state.yaw, 0, 1, 0, 0.02, false)
  const parked = p.clone()
  forest.update(camera, 0, 0, 0, 0, 0, true)
  expect(forest.indoors).toBe(true)
  expect(play).toHaveBeenCalledOnce()
  expect(forest.update(camera, 0, 0, 0, 0, 9, false).hint).toContain('Квест пройден')
  for (let i = 0; i < 60 && forest.indoors; i++)
    forest.update(camera, Math.PI, 0, 1, 0, 0.02, false)
  expect(forest.indoors).toBe(false)
  expect(p.equals(parked)).toBe(true)
  expect(pause).toHaveBeenCalledOnce()
})
