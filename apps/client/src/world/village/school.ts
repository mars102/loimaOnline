import * as T from 'three'
import { model } from '../../entities/WinterPerson'
import type { VillageKit } from './types'

export function makeSchool({
  scene,
  buildings,
  obstacles,
  sign,
}: Pick<VillageKit, 'scene' | 'buildings' | 'obstacles' | 'sign'>) {
  const school = model(scene, -82, 0, 7)
  const g = school.node
  g.name = 'Школа · Центральная, 5'
  const angle = Math.PI + 0.62
  g.rotation.y = angle
  function block(x: number, z: number, w: number, d: number) {
    const p = g.localToWorld(new T.Vector3(x, 0, z))
    const b = { x: p.x, z: p.z, w, d, angle }
    obstacles.push(b)
    return b
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    school.add(c, x, y, z, w / 2, h / 2, d / 2, 0, true)
  }
  const cream = 0xd3c7b0,
    white = 0xf1eee2,
    blue = 0x335369,
    steel = 0x46525c,
    snow = 0xe2edfa
  buildings.push({ ...block(0, 0, 30, 10), label: 'Школа' })
  box(cream, 0, 3.8, 0, 30, 7.6, 10)
  box(0x958a79, 0, 0.52, 0, 30.15, 1.04, 10.15)
  box(white, 0, 4.14, 5.04, 30.14, 0.2, 0.08)
  const brick = document.createElement('canvas')
  brick.width = 1024
  brick.height = 256
  const ctx = brick.getContext('2d')!
  ctx.fillStyle = '#aa9e8d'
  ctx.fillRect(0, 0, 1024, 256)
  for (let row = 0; row < 64; row++)
    for (let col = -1; col < 86; col++) {
      ctx.fillStyle = ['#d9cfba', '#e3d8c3', '#d5cab5'][(row * 7 + col * col) % 3]
      ctx.fillRect(col * 12 + (row % 2) * 6, row * 4, 11.4, 3.55)
    }
  const map = new T.CanvasTexture(brick)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const wall = new T.Mesh(
    new T.PlaneGeometry(30, 6.56),
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
    }),
  )
  wall.rotation.y = Math.PI
  wall.position.set(0, 4.32, -5.012)
  g.add(wall)
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 4.2
    box(white, x, 0.52, -5.09, 1.35, 0.53, 0.06)
    box(steel, x, 0.52, -5.13, 1.21, 0.41, 0.035)
    box(white, x, 0.52, -5.16, 0.045, 0.45, 0.04)
  }
  for (const s of [-1, 1]) {
    const roof = new T.Mesh(
      new T.BoxGeometry(30.85, 0.21, 5.57),
      new T.MeshStandardMaterial({ color: snow }),
    )
    roof.position.set(0, 8.07, s * 2.7)
    roof.rotation.x = s * 0.19
    g.add(roof)
    box(steel, 0, 7.53, s * 5.36, 30.84, 0.17, 0.13)
    for (let i = 0; i < 10; i++) box(cream, s * 14.96, 7.61 + i * 0.1, 0, 0.08, 0.105, 10 - i)
    for (const floor of [0, 1]) {
      const y = 2.55 + floor * 3.35
      const count = s === -1 ? 14 : 10
      const w = s === -1 ? 1.59 : 2.4
      for (let j = 0; j < count; j++) {
        if (s === 1 && (j === 4 || j === 5)) continue
        const x = ((j - (count - 1) / 2) * 29.6) / count
        const glass =
          (j + floor * 2) % 6 === 1 ? 0xf9d799 : [blue, 0x69787c, 0x596975][(j + floor) % 3]
        box(white, x, y, s * 5.06, w, 1.94, 0.11)
        box(glass, x, y, s * 5.13, w - 0.13, 1.81, 0.04)
        box(white, x, y + 0.51, s * 5.16, w, 0.055, 0.04)
        if (floor === 0) {
          box(white, x, y, s * 5.16, 0.075, 1.86, 0.04)
          box(white, x + w * 0.24, y - 0.1, s * 5.16, w * 0.46, 0.05, 0.04)
        } else
          for (const side of [-1, 1])
            box(white, x + side * w * 0.17, y, s * 5.16, 0.054, 1.86, 0.04)
        box(snow, x, y - 0.99, s * 5.13, w + 0.1, 0.085, 0.29)
      }
      for (const z of [-2, 2]) {
        box(white, s * 15.05, y, z, 0.12, 1.98, 2.2)
        box(blue, s * 15.13, y, z, 0.06, 1.8, 2)
        box(white, s * 15.18, y, z, 0.04, 1.8, 0.08)
      }
    }
    box(white, s * 2.7, 3.84, 5.15, 0.44, 7.56, 0.36)
    box(blue, s * 0.65, 1.65, 5.15, 1.26, 2.36, 0.2)
    box(0xe4cfa7, s * 0.65, 2.01, 5.27, 1, 0.97, 0.05)
    box(steel, s * 2.2, 1.7, 7.1, 0.13, 3.4, 0.13)
    box(blue, s * 1.12, 6.11, 5.09, 2.14, 1.75, 0.12)
    box(white, s * 1.12, 6.11, 5.18, 0.06, 1.77, 0.08)
  }
  box(blue, 0, 3.42, 6.26, 5.9, 0.26, 2.7)
  box(snow, 0, 3.61, 6.26, 6, 0.16, 2.8)
  sign('ШКОЛА', 4.72, 0.96, 0, 4.53, 5.24, g, '#214960', '#fff4d8')
  sign('Центральная, 5', 1.45, 0.42, 3.82, 1.53, 5.22, g, '#214960', '#ffffff')
  for (let i = 0; i < 4; i++)
    box(0x858e95, 0, 0.072 + i * 0.14, 6.62 - i * 0.18, 5.35, 0.14, 3.26 - i * 0.36)
  block(0, 6.65, 5.4, 3.3)
  box(0xb4c2cf, 0, 0.018, 13, 3.7, 0.032, 10)
  // Leave a central opening to the street and a side passage to the playing field.
  for (const s of [-1, 1]) {
    block(9.5 * s, 14, 15, 0.13)
    for (const y of [0.27, 1.12]) box(blue, 9.5 * s, y, 14, 15, 0.068, 0.07)
    for (let i = 0; i <= 45; i++) {
      const post = i % 9 === 0
      box(blue, s * (2 + i / 3), 0.65, 14, post ? 0.106 : 0.036, post ? 1.45 : 1.2, 0.06)
    }
    for (const y of [0.27, 1.12]) box(blue, s * 17, y, 6, 0.08, 0.07, 16)
    for (let j = 0; j < 48; j++) box(blue, s * 17, 0.63, -2 + j / 3, 0.055, 1.26, 0.055)
    box(snow, s * 17, 1.23, 6, 0.12, 0.08, 16)
    block(17 * s, 6, 0.12, 16)
  }
  // Horizontal bars and a climbing ladder.
  for (let i = 0; i < 4; i++) {
    const x = -13 + i * 1.95,
      h = 2.36 - 0.26 * Math.max(0, i - 1)
    box(blue, x, h / 2, 10, 0.095, h, 0.095)
    if (i < 3) box(0xce6844, x + 0.975, 2.34 - i * 0.26, 10, 1.95, 0.067, 0.067)
  }
  for (let i = 1; i <= 7; i++) box(steel, -12.025, i * 0.29, 10, 1.94, 0.054, 0.054)
  block(-10.08, 10, 6, 0.15)
  for (const x of [6, 11]) {
    for (const s of [-1, 1]) box(blue, x + s * 0.84, 0.24, 10.5, 0.1, 0.48, 0.53)
    box(0x82563c, x, 0.48, 10.5, 2.26, 0.11, 0.52)
    box(snow, x, 0.56, 10.5, 2.25, 0.06, 0.52)
    block(x, 10.5, 2.26, 0.54)
  }
  // Street garden. Both ends are open for the walk around to the courtyard.
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 1.32
    if (i % 4 === 0) continue
    const h = 0.42 + 0.14 * (i % 3)
    school.add(0x374f42, x, h, -6.27, 0.64, h, 0.52)
    school.add(snow, x, 1.79 * h, -6.27, 0.55, 0.16, 0.49)
    block(x, -6.27, 1, 0.8)
  }
  for (const x of schoolBirches) {
    box(0x865834, x, 4.03, -11.27, 0.37, 0.57, 0.34)
    box(0x49392f, x, 4.35, -11.29, 0.5, 0.08, 0.52)
    box(snow, x, 4.42, -11.29, 0.52, 0.075, 0.53)
    school.add(0x231e18, x, 4.11, -11.45, 0.077, 0.077, 0.016)
    box(0x594631, x, 3.96, -11.51, 0.045, 0.045, 0.16)
  }
  for (const y of [0.24, 0.76]) box(0x544e42, 0, y, -12.5, 29, 0.07, 0.07)
  for (let i = -58; i <= 58; i++) box(0x735f49, i * 0.25, 0.47, -12.5, 0.115, 0.94, 0.06)
  block(0, -12.5, 29, 0.1)
  school.finish()
  return g
}

export const schoolBirches = [-12, -6.3, 5.9, 12.8]
