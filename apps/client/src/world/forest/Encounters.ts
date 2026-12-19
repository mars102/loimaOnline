import { wolfCall } from '../../systems/ForestAudio'
import * as T from 'three'
import { climate } from '../Weather'
import { crack } from './Lake'
import type { Ground } from './Impacts'

export const atHut = (x: number, z: number, r = 0) =>
  Math.abs(x + 61) < 2.4 + r && Math.abs(z + 47) < 2 + r
export function encounters(scene: T.Scene, ground: Ground) {
  const hut = new T.Group()
  hut.name = 'Заброшенная избушка'
  hut.position.set(-61, ground(-61, -47), -47)
  scene.add(hut)
  const box = new T.BoxGeometry()
  function plank(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    const m = new T.Mesh(box, new T.MeshLambertMaterial({ color: c }))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    hut.add(m)
    return m
  }
  for (let i = 0; i < 13; i++)
    plank(0, 0.1 + i * 0.19, 0, 4.8, 0.18, 4, i % 2 ? 0x503b2d : 0x634737)
  for (const s of [-1, 1]) plank(0, 2.95, s * 1.14, 5.5, 0.24, 2.78, 0xd7e3ed).rotation.x = 0.42 * s
  plank(2.42, 1, 0, 0.1, 2.04, 1.14, 0x211d1a)
  for (let i = 0; i < 3; i++)
    plank(2.5, 0.45 + i * 0.58, 0, 0.08, 0.19, 1.83, 0x87674b).rotation.x = i % 2 ? 0.28 : -0.36
  const eyes = new T.Group()
  scene.add(eyes)
  const glow = new T.MeshBasicMaterial({ color: 0xff4320 })
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      const eye = new T.Mesh(new T.SphereGeometry(0.038, 6, 4), glow)
      eye.position.set((i - 1) * 3 + s * 0.11, 0.71, -6 - i * 0.65)
      eyes.add(eye)
    }
  let delay = 0,
    stalled = false,
    found = false,
    watch = 0,
    storm = 0
  function reset() {
    delay = 65 + Math.random() * 65
    stalled = found = eyes.visible = false
    watch = storm = 0
    climate.squall = 0
  }
  reset()
  return {
    reset,
    get stalled() {
      return stalled
    },
    restart() {
      stalled = false
    },
    step(p: T.Vector3, dt: number, riding: boolean, safe: boolean, warm: boolean) {
      hut.visible = p.distanceToSquared(hut.position) < 55 ** 2
      watch = Math.max(0, watch - dt)
      eyes.visible = watch > 0 && climate.day.value < 0.4
      storm = Math.max(0, storm - dt)
      climate.squall = Math.min(1, storm / 4, (25 - storm) / 4)
      if (!safe) return ''
      delay -= dt
      if (!found && p.distanceToSquared(hut.position) < 8 ** 2) {
        found = true
        return 'Старая избушка · Дверь заколочена'
      }
      if (warm && climate.day.value < 0.4 && watch === 0 && Math.random() < dt * 0.09) {
        eyes.position.copy(p)
        eyes.position.y = 0
        watch = 6
        wolfCall()
        return 'Между деревьями блеснули глаза…'
      }
      if (delay > 0) return ''
      delay = 70 + Math.random() * 85
      const roll = Math.random()
      if (riding && roll < 0.3) {
        stalled = true
        return 'Заглох мотор · E для запуска'
      }
      if (roll < 0.64 && climate.automatic) {
        storm = 25
        return 'Налетает метель!'
      }
      crack(true)
      return 'Вдалеке слышен выстрел'
    },
  }
}
