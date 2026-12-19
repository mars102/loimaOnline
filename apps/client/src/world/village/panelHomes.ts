import { elevation } from './terrain'
import * as T from 'three'
import { model } from '../../entities/WinterPerson'
import type { VillageKit } from './types'

const angle = Math.PI + Math.atan2(15, 21)
const width = 21,
  depth = 10
// One tiled facade for all six long walls, with recessed frames and stairwell windows.
function facade() {
  const canvas = document.createElement('canvas')
  canvas.width = 2100
  canvas.height = 960
  const ctx = canvas.getContext('2d')!
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  rect('#827e75', 0, 0, 2100, 960)
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 7; i++) {
      const x = i * 300,
        y = row * 300
      rect((i + row) % 3 ? '#cec9b9' : '#c6c2b5', x + 2, y + 2, 296, 296)
      const stair = i === 1 || i === 5
      if (stair && row === 2) continue
      const w = stair ? 94 : i % 3 === 0 ? 194 : 149
      const left = x + 150 - w / 2,
        top = y + (stair ? 140 : 70)
      rect('#99958e', left - 8, top - 6, w + 16, 164)
      rect('#f1ece2', left, top, w, 148)
      const n = w > 180 ? 3 : 2
      const lit = (row * 7 + i * 3) % 5 < 2
      for (let j = 0; j < n; j++) {
        const u = left + 6 + (j * (w - 6)) / n
        rect(lit ? '#ffd496' : '#445765', u, top + 6, (w - 6) / n - 5, 136)
        rect(lit ? '#dfab71' : '#758790', u, top + 8, 12, 133)
        rect('#ffffff30', u + 14, top + 7, 5, 131)
      }
      rect('#dedbd1', left, top + 43, w, 5)
      rect('#6e6c68', left - 6, top + 149, w + 12, 7)
      rect('#fffafa', left - 7, top + 146, w + 14, 5)
    }
  }
  for (let i = 0; i < 2100; i += 8) rect('#544d4210', i, 0, 1, 900)
  for (let i = 0; i < 900; i += 8) rect('#544d4210', 0, i, 2100, 1)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.34,
  })
}
export function panelHomes(
  { scene, buildings, obstacles }: Pick<VillageKit, 'scene' | 'buildings' | 'obstacles'>,
  wallMaterial: T.Material = facade(),
) {
  const home = model(scene)
  const root = home.node
  const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    home.add(c, x, y, z, w / 2, h / 2, d / 2, 0, true)
  const frame = 0x898883,
    snow = 0xe6edf4,
    green = 0x26524b
  box(frame, 0, 4.8, 0, width, 9.6, depth)
  const wall = new T.Mesh(new T.PlaneGeometry(width, 9.6), wallMaterial)
  const roof = new T.Mesh(
    new T.BoxGeometry(21.65, 0.23, 5.63),
    new T.MeshStandardMaterial({ color: snow }),
  )
  for (const s of [-1, 1]) {
    const face = wall.clone()
    face.position.set(0, 4.8, s * 5.012)
    face.rotation.y = s < 0 ? Math.PI : 0
    root.add(face)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        box(0xc3bfb3, s * 10.51, 2.1 + i * 3, j * 2.5 - 3.75, 0.05, 2.95, 2.45)
    const slope = roof.clone()
    slope.position.set(0, 10.38, s * 2.66)
    slope.rotation.x = s * 0.29
    root.add(slope)
    const end = new T.Mesh(
      new T.ConeGeometry(1, 1.63, 4).rotateY(Math.PI / 4),
      new T.MeshStandardMaterial({ color: 0x736359 }),
    )
    end.scale.set(0.12, 1, 7.08)
    end.position.set(s * 10.48, 10.4, 0)
    root.add(end)
    const x = s * 6
    box(green, x, 1.42, 5.07, 1.64, 2.44, 0.14)
    box(0x302924, x, 1.43, 5.16, 0.045, 2.43, 0.04)
    box(0xc9bb95, x + 0.14, 1.35, 5.2, 0.045, 0.34, 0.06)
    box(green, x, 2.79, 5.85, 3.2, 0.16, 1.75)
    box(snow, x, 2.91, 5.85, 3.24, 0.09, 1.8)
    for (const side of [-1, 1]) box(green, x + side * 1.41, 1.44, 6.53, 0.08, 2.7, 0.08)
    for (let i = 0; i < 3; i++)
      box(frame, x, 0.06 + i * 0.12, 5.91 - i * 0.2, 3.04, 0.12, 1.86 - i * 0.4)
    box(0x9ca5ab, x, 11.02, -0.75, 0.62, 1.24, 0.8)
    box(snow, x, 11.68, -0.75, 0.78, 0.12, 0.98)
    for (const z of [-1, 1]) box(frame, s * 10.46, 4.92, z * 5.08, 0.12, 9.5, 0.13)
  }
  // Keep the walk to each entrance and the road clear.
  for (const s of [-1, 1]) {
    const x = s * 2.85
    for (const edge of [-0.78, 0.78]) {
      box(green, x + edge, 0.42, 6.34, 0.075, 0.84, 0.075)
      box(green, x + edge, 0.21, 6.78, 0.075, 0.42, 0.075)
    }
    for (const y of [0.64, 0.83]) box(0x986039, x, y, 6.34, 1.96, 0.14, 0.08)
    box(0x986039, x, 0.43, 6.56, 1.96, 0.09, 0.52)
    box(snow, x, 0.49, 6.56, 1.95, 0.05, 0.51)
    box(0xffe6af, s * 6, 2.56, 5.22, 0.39, 0.17, 0.19)
    for (let i = 0; i < 5; i++) box(green, s * 8.98, 0.21, 6.3 + i * 0.16, 1.53, 0.39, 0.14)
    box(snow, s * 8.98, 0.44, 6.62, 1.55, 0.12, 0.83)
    for (let j = 0; j < 5; j++)
      home.add(0x375342, s * 8.98 + 0.26 * (j - 2), 0.55, 6.62, 0.19, 0.28, 0.2)
  }
  home.finish()
  for (let i = 0; i < 3; i++) {
    const house = i === 0 ? root : root.clone()
    const x = -52 - 21 * i,
      z = 88 + 15 * i
    house.name = 'Панельный дом ' + (i + 1)
    house.position.set(x, elevation(x, z), z)
    house.rotation.set(0, angle, 0)
    if (i) scene.add(house)
    const footprint = { x, z, w: width, d: depth, angle }
    buildings.push(footprint)
    obstacles.push(footprint)
    for (const side of [-1, 1]) {
      const p = house.localToWorld(new T.Vector3(side * 6, 0, 5.9))
      for (const [u, w] of [
        [2.85, 1.96],
        [8.98, 1.55],
      ]) {
        const yard = house.localToWorld(new T.Vector3(side * u, 0, 6.6))
        obstacles.push({ x: yard.x, z: yard.z, w, d: 0.82, angle })
      }
      obstacles.push({ x: p.x, z: p.z, w: 3.1, d: 1.8, angle })
    }
  }
}
