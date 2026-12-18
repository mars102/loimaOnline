import { Hunt } from '../../systems/Hunt'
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
  const hunt = new Hunt()
  const forest = createForest(false, 'test.wav', hunt)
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
  forest.huntAction()
  expect(hunt.inventory).toBe('empty')
  expect(forest.summoned).toBe(false)
  expect(forest.update(camera, 0, 0, 0, 0, 0, false).hint).toContain('лавки')
  forest.update(camera, 0, 0, 0, 0, 9, false)
  for (let i = 0; i < 60 && forest.indoors; i++)
    forest.update(camera, Math.PI, 0, 1, 0, 0.02, false)
  expect(forest.indoors).toBe(false)
  expect(p.equals(parked)).toBe(true)
  expect(pause).toHaveBeenCalledOnce()
})

it('carries one gun, hits cans, reloads and awards the stag achievement', () => {
  const context = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'createRadialGradient' ? () => ({ addColorStop: vi.fn() }) : () => undefined,
    },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  vi.stubGlobal(
    'Audio',
    class {
      pause = vi.fn()
      play = vi.fn(async () => {})
    },
  )
  const hunt = new Hunt()
  const forest = createForest(false, 'test.wav', hunt)
  const camera = new PerspectiveCamera(70, 1.5, 0.08, 570)
  forest.reset(camera)
  camera.position.set(trail(-82) - 11, 1.69, -84)
  const start = camera.position.clone()
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
  })
  const tick = (yaw: number, pitch: number, action = false) =>
    forest.update(camera, yaw, pitch, 0, 0, 0.55, action)
  expect(tick(0, 0).label).toContain('Взять ружьё')
  tick(0, 0, true)
  expect(forest.shooting).toBe(true)
  tick(0.42, 0.2)
  forest.fire(camera)
  expect(tick(0, 0).hint).toContain('0 / 7')
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.61
    const y = (i % 2 ? 1.95 : 1.15) - camera.position.y
    const yaw = -Math.atan2(x, 7.13),
      pitch = Math.atan2(y, Math.hypot(x, 7.13))
    tick(yaw, pitch)
    forest.fire(camera)
    forest.fire(camera)
    const result = tick(yaw, pitch)
    if (i % 2 === 0 && i < 6) {
      expect(forest.reloading).toBe(true)
      expect(forest.ammo).toBe(0)
      forest.fire(camera)
      for (let j = 0; j < 3; j++) tick(yaw, pitch)
      expect(forest.reloading).toBe(false)
      expect(forest.ammo).toBe(2)
    }
    if (i === 6) expect(result.hint).toBe('Все сбиты! · Выстрелов 8')
  }
  for (let i = 0; i < 8; i++) tick(0, 0)
  expect(tick(0, 0).hint).toContain('0 / 7')
  forest.update(camera, 0, 0, 0, -1, 0.23, false)
  expect(camera.position.x).toBeLessThan(start.x)
  forest.pocket()
  expect(forest.shooting).toBe(false)
  forest.fire(camera)
  expect(forest.ammo).toBe(2)
  forest.pocket()
  forest.drop(camera)
  expect(forest.carrying).toBe(false)
  expect(tick(0, 0).label).toContain('Подобрать')
  tick(0, 0, true)
  expect(forest.shooting).toBe(true)
  const stag = forest.scene.getObjectByName('Forest stag')!
  expect(stag.visible).toBe(false)
  forest.huntAction()
  expect(forest.summoned).toBe(false)
  expect(hunt.buy()).toBe(true)
  expect(hunt.balance).toBe(150)
  expect(hunt.buy()).toBe(false)
  expect(hunt.trade()).toBe(false)
  expect(new Hunt().inventory).toBe('bottle')
  camera.position.set(trail(-82), 1.69, -81)
  tick(0, 0, true)
  expect(forest.indoors).toBe(true)
  forest.huntAction()
  expect(forest.huntLabel).toContain('Отдать')
  forest.huntAction()
  expect(hunt.inventory).toBe('call')
  expect(new Hunt().inventory).toBe('call')
  expect(forest.summoned).toBe(false)
  tick(0, 0, true)
  forest.huntAction()
  expect(forest.summoned).toBe(true)
  expect(stag.visible).toBe(false)
  forest.pocket()
  tick(0, 0)
  tick(0, 0)
  tick(0, 0)
  expect(stag.visible).toBe(true)
  camera.position.set(6.7, 1.69, -80)
  camera.lookAt(stag.position.x, 1.25, stag.position.z)
  forest.fire(camera)
  expect(forest.celebrating).toBe(true)
  expect(storage.get('loima.achievement.stag')).toBe('1')
  expect(createForest(false, 'test.wav').achievement).toBe(true)
})
