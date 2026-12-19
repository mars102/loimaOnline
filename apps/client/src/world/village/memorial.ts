import { memorialOffset } from './terrain'
import * as T from 'three'
import { model } from '../../entities/WinterPerson'
import type { VillageKit } from './types'

export function memorial(
  shop: T.Group,
  { obstacles, sign }: Pick<VillageKit, 'obstacles' | 'sign'>,
) {
  const square = model(shop, -memorialOffset, 0, -1)
  const g = square.node
  g.name = 'Мемориал землякам'
  const stone = 0x878988,
    iron = 0x283539,
    snow = 0xe0ebfa,
    wood = 0x855333,
    green = 0x247457
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    square.add(c, x, y, z, w / 2, h / 2, d / 2, 0, true)
  }
  function block(x: number, z: number, w: number, d: number) {
    const p = g.localToWorld(new T.Vector3(x, 0, z))
    obstacles.push({ x: p.x, z: p.z, w, d, angle: shop.rotation.y })
  }
  box(0xb3bcc3, 0, -0.045, 0, 10.8, 0.14, 7)
  for (let i = -5; i <= 5; i++) box(0x929fa9, i, 0.027, 0, 0.014, 0.003, 7)
  for (let i = -3; i <= 3; i++) box(0x929fa9, 0, 0.027, i, 10.8, 0.003, 0.014)
  for (const x of [-4.25, -2.16, 0.06, 4.2]) {
    block(x, 2.94, 1.66, 0.53)
    for (const s of [-1, 1]) {
      box(iron, x + s * 0.65, 0.46, 3.15, 0.06, 0.87, 0.06)
      box(iron, x + s * 0.65, 0.24, 2.76, 0.06, 0.45, 0.06)
    }
    for (const y of [0.64, 0.83]) box(wood, x, y, 3.15, 1.66, 0.15, 0.07)
    box(wood, x, 0.46, 2.94, 1.66, 0.09, 0.46)
    box(snow, x, 0.52, 2.94, 1.65, 0.045, 0.45)
  }
  for (const x of [-5, 5]) {
    block(x, -1, 0.18, 0.18)
    box(iron, x, 1.53, -1, 0.076, 3, 0.076)
    box(iron, x, 2.96, -1, 0.99, 0.065, 0.07)
    for (const s of [-1, 1]) {
      const globe = new T.Mesh(
        new T.SphereGeometry(0.154, 10, 8),
        new T.MeshBasicMaterial({ color: 0xffe6b3 }),
      )
      globe.position.set(x + s * 0.45, 3.12, -1)
      g.add(globe)
    }
  }
  // Collective inscription until the original rolls of honour can be transcribed.
  const texts = ['ПАВШИМ', 'ЗЕМЛЯКАМ', '1941 — 1945', 'ВЕЧНАЯ', 'ПАМЯТЬ']
  block(-1.88, -2.61, 6.2, 0.5)
  for (let i = 0; i < texts.length; i++) {
    const x = -4.36 + i * 1.24
    box(stone, x, 0.14, -2.61, 1.2, 0.25, 0.5)
    box(iron, x, 0.76, -2.61, 0.083, 1.22, 0.09)
    box(0x20262c, x, 1.16, -2.61, 1.21, 0.88, 0.12)
    box(snow, x, 1.62, -2.61, 1.21, 0.053, 0.14)
    sign(texts[i], 1.13, 0.32, x, 1.16, -2.54, g, '#24292c', '#f3e5bd')
    square.add(0xd5b06d, x, 1.45, -2.54, 0.044, 0.044, 0.015)
  }
  const x = 2.62,
    z = -2.15
  block(x, z, 2.48, 2.22)
  box(stone, x, 0.15, z, 2.55, 0.28, 2.24)
  box(0x646e77, x, 0.53, z, 2.29, 0.58, 1.92)
  sign('1941  ★  1945', 2.22, 0.37, x, 0.63, z + 0.97, g, '#d4d6d4', '#a52220')
  for (let j = 0; j < 7; j++)
    box(green, x, 0.88 + j * 0.106, z, 2.16 - j * 0.164, 0.109, 1.86 - j * 0.14)
  box(stone, x, 1.66, z, 1.17, 0.19, 1.03)
  box(snow, x, 1.77, z, 1.18, 0.05, 1.05)
  for (let j = 0; j < 5; j++) {
    const u = x + (j - 2) * 0.49
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7
      square.add(
        k % 3 ? 0x224d38 : j % 2 ? 0xbf2531 : 0xffedb5,
        u + 0.2 * Math.cos(a),
        0.19 + 0.125 * Math.sin(a),
        z + 1.18 - 0.08 * Math.sin(a),
        0.084,
        0.092,
        0.057,
      )
    }
  }
  const statue = model(g, x, 1.79, z)
  const silver = 0xbec5ce,
    shade = 0x89949f,
    light = 0xe1e5eb
  const add = statue.add
  for (const s of [-1, 1]) {
    const foot = s * 0.17
    add(shade, foot, 0.095, -foot, 0.125, 0.11, 0.235)
    add(silver, foot, 0.49, -foot - 0.06, 0.108, 0.45, 0.14, s * 0.053)
    add(silver, foot, 0.97, -foot * 0.5, 0.152, 0.39, 0.165, s * 0.086)
    add(silver, s * 0.34, 1.62, 0, 0.12, 0.32, 0.136, s * 0.12)
    add(silver, s * 0.38, 1.14, 0.055, 0.091, 0.261, 0.115, -s * 0.05)
    add(shade, s * 0.38, 0.87, 0.1, 0.078, 0.115, 0.084)
    add(light, s * 0.19, 1.69, 0.184, 0.078, 0.087, 0.026, 0, true)
  }
  add(silver, 0, 1.22, 0, 0.334, 0.27, 0.25)
  add(silver, 0, 1.6, 0, 0.325, 0.425, 0.218)
  add(shade, 0, 1.41, 0, 0.315, 0.06, 0.237)
  add(light, 0, 1.41, 0.24, 0.062, 0.047, 0.015, 0, true)
  add(shade, 0, 1.67, 0.218, 0.04, 0.367, 0.014, 0.79, true)
  add(silver, 0, 1.99, 0, 0.127, 0.148, 0.129)
  add(silver, 0, 2.17, 0.022, 0.159, 0.217, 0.177)
  add(light, 0, 2.156, 0.194, 0.032, 0.057, 0.032)
  for (const s of [-1, 1]) add(shade, s * 0.061, 2.202, 0.18, 0.037, 0.012, 0.009)
  add(shade, 0, 2.092, 0.182, 0.047, 0.008, 0.01)
  add(silver, 0, 2.333, 0, 0.197, 0.132, 0.209)
  add(shade, 0, 2.292, 0.063, 0.205, 0.028, 0.204)
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13
    add(
      i % 2 ? shade : silver,
      0.415 + 0.246 * Math.cos(a),
      0.493 + 0.329 * Math.sin(a),
      0.174,
      0.062,
      0.071,
      0.061,
    )
  }
  statue.finish()
  for (const [tx, tz, h] of [
    [2.3, -5.7, 6.6],
    [-4.7, -5.6, 4.7],
  ]) {
    block(tx, tz, 0.36, 0.36)
    box(wood, tx, h / 2, tz, 0.22, h, 0.22)
    for (let i = 0; i < 9; i++) {
      const radius = h * (0.23 - 0.019 * i)
      for (let j = 0; j < 7; j++) {
        const a = (j * 2 * Math.PI) / 7 + i * 2.39
        const bx = tx + radius * 0.52 * Math.cos(a),
          bz = tz + radius * 0.52 * Math.sin(a)
        const by = h * (0.21 + 0.087 * i) + 0.1 * Math.sin(j * 4)
        square.add(i % 2 ? 0x193e39 : 0x245348, bx, by, bz, radius * 0.57, 0.36, radius * 0.57)
        square.add(snow, bx, by + 0.23, bz, radius * 0.52, 0.24, radius * 0.52)
      }
    }
  }
  square.finish()
  return g
}
