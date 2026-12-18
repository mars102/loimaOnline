import { snow } from './winter'
import * as T from 'three'
import type { VillageKit } from './types'

export function playground({
  bank,
  obstacles,
  box,
  dirt,
}: Pick<VillageKit, 'bank' | 'obstacles' | 'box' | 'dirt'>) {
  const yard = new T.Group()
  yard.name = 'Детская площадка'
  bank.add(yard)
  yard.position.set(13.5, 0, 4)
  const sand = dirt.clone()
  sand.map = dirt.map!.clone()
  sand.map.repeat.set(4, 5)
  box(10, 0.06, 14, 0, -0.01, 0, sand, yard)
  function block(x: number, z: number, w: number, d: number) {
    const p = yard.localToWorld(new T.Vector3(x, 0, z))
    obstacles.push({ x: p.x, z: p.z, w, d, angle: bank.rotation.y })
  }
  const red = 0xd43932,
    blue = 0x2356ab,
    yellow = 0xffbd18,
    steel = 0x657889,
    wood = 0xb36a37,
    green = 0x288365
  const sides = [-1, 1]
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 10)
  const batches = new Map<T.BufferGeometry, Array<[T.Matrix4, number]>>()
  const part = new T.Object3D()
  function add(geo: T.BufferGeometry, color: number) {
    part.updateMatrix()
    if (!batches.has(geo)) batches.set(geo, [])
    batches.get(geo)!.push([part.matrix.clone(), color])
  }
  function panel(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.set(tilt, 0, 0)
    add(cube, color)
  }
  type Point = [number, number, number]
  const up = new T.Vector3(0, 1, 0)
  function bar(color: number, a: Point, b: Point, r = 0.032) {
    const delta = new T.Vector3(...b).sub(new T.Vector3(...a))
    part.position.set(...a).addScaledVector(delta, 0.5)
    part.scale.set(r, delta.length(), r)
    part.quaternion.setFromUnitVectors(up, delta.normalize())
    add(pole, color)
  }
  // Tower, stairs and chute
  block(-2, -2.5, 1.4, 4.6)
  block(-2, 1.05, 0.86, 2.7)
  panel(blue, -2, 1.4, -1, 1.45, 0.14, 1.45)
  for (const s of sides) {
    const x = -2 + s * 0.65
    for (const z of [-1.65, -0.35]) bar(steel, [x, 0, z], [x, 3.24, z], 0.057)
    panel(yellow, x, 1.86, -1, 0.08, 0.78, 1.26)
    panel(0xe9f3ff, -2, 3.35, -1 + s * 0.45, 1.92, 0.1, 1.06, s * 0.45)
    panel(yellow, -2, 3.25, -1 + s * 0.45, 1.88, 0.12, 1.04, s * 0.45)
    panel(red, -2, 3.02, -1 + s * 0.9, 1.88, 0.23, 0.08)
    bar(blue, [x, 0.04, -4.4], [x, 1.41, -1.65], 0.055)
    bar(blue, [x, 0.85, -4.4], [x, 2.22, -1.65])
    for (let i = 0; i < 6; i++) {
      const z = -4.4 + i * 0.55
      bar(steel, [x, 0.04 + i * 0.274, z], [x, 0.85 + i * 0.274, z], 0.021)
    }
    panel(red, -2 + s * 0.4, 0.92, 0.84, 0.075, 0.27, 2.7, 0.47)
    panel(red, -2 + s * 0.4, 0.32, 2.28, 0.075, 0.22, 0.52)
  }
  for (let i = 0; i < 8; i++) panel(wood, -2, 0.17 + i * 0.17, -4.23 + i * 0.34, 1.27, 0.09, 0.34)
  panel(steel, -2, 0.84, 0.84, 0.78, 0.08, 2.7, 0.47)
  panel(steel, -2, 0.23, 2.28, 0.78, 0.08, 0.52)
  // Spiral climber
  block(-0.62, -1, 1.22, 1.22)
  bar(steel, [-0.62, 0, -1], [-0.62, 2.33, -1], 0.047)
  function spiral(i: number): Point {
    return [
      -0.62 + 0.6 * Math.cos((i * Math.PI) / 12),
      0.1 + i * 0.03,
      -1 + 0.6 * Math.sin((i * Math.PI) / 12),
    ]
  }
  for (let i = 0; i < 72; i++) bar(blue, spiral(i), spiral(i + 1))
  for (const s of sides) bar(steel, [-0.62, 2.26, -1], [-1.35, 2.26, -1 + s * 0.65])
  // A-frame swing
  block(2.65, -4.4, 3.2, 2.25)
  bar(red, [1.15, 2.52, -4.4], [4.15, 2.52, -4.4], 0.068)
  for (const s of sides) {
    for (const t of sides)
      bar(blue, [2.65 + s * 1.6, 0, -4.4 + t * 1.14], [2.65 + s * 1.4, 2.52, -4.4], 0.058)
    bar(red, [2.65 + s * 0.39, 0.48, -4.4], [2.65 + s * 0.39, 2.52, -4.4], 0.021)
    bar(red, [2.65 + s * 0.39, 0.48, -4.4], [2.65 + s * 0.39, 0.85, -4.64], 0.023)
  }
  panel(yellow, 2.65, 0.48, -4.4, 0.86, 0.09, 0.48)
  panel(yellow, 2.65, 0.81, -4.64, 0.86, 0.22, 0.06)
  // Merry-go-round
  block(2.4, 0.35, 2.24, 2.24)
  bar(steel, [2.4, 0.1, 0.35], [2.4, 0.22, 0.35], 1.15)
  bar(red, [2.4, 0, 0.35], [2.4, 0.85, 0.35], 0.08)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    function point(r: number, y: number, t = 0): Point {
      return [
        2.4 + r * Math.cos(angle) - t * Math.sin(angle),
        y,
        0.35 + r * Math.sin(angle) + t * Math.cos(angle),
      ]
    }
    bar(red, point(0, 0.78), point(0.57, 0.78))
    bar(yellow, point(0.84, 0.43), point(0.84, 0.51), 0.27)
    for (const s of sides) bar(red, point(0.84, 0.21, 0.23 * s), point(0.98, 0.86, 0.23 * s))
    bar(red, point(0.98, 0.86, -0.23), point(0.98, 0.86, 0.23))
  }
  // Bench, rocker and low perimeter with an open entrance
  block(-2.6, 5.6, 2.5, 0.6)
  for (const s of sides) {
    const x = -2.6 + s
    bar(blue, [x, 0, 5.4], [x, 0.94, 5.32], 0.045)
    bar(blue, [x, 0, 5.8], [x, 0.46, 5.8], 0.045)
    panel(wood, -2.6, 0.46, 5.62 + s * 0.13, 2.5, 0.07, 0.24)
    panel(wood, -2.6, 0.77 + s * 0.1, 5.34, 2.5, 0.16, 0.06)
    bar(blue, [5 * s, 0.54, -7], [5 * s, 0.54, 7])
    block(5 * s, 0, 0.06, 14)
    for (let i = 0; i <= 7; i++) {
      const z = i * 2 - 7
      bar(red, [5 * s, 0, z], [5 * s, 0.6, z])
      if (i < 7)
        for (const t of sides) bar(yellow, [5 * s, 0.51, z + 1 + t], [5 * s, 0.09, z + 1], 0.019)
    }
  }
  block(2.5, 4.65, 0.85, 1.3)
  bar(steel, [2.5, 0, 4.65], [2.5, 0.48, 4.65], 0.1)
  panel(green, 2.5, 0.5, 4.65, 0.55, 0.13, 1.12)
  for (const s of sides) panel(yellow, 2.5 + s * 0.3, 0.69, 4.65, 0.08, 0.52, 1.15)
  bar(red, [2.5, 0.52, 5], [2.5, 1.02, 5], 0.05)
  bar(blue, [2, 1.02, 5], [3, 1.02, 5])
  const drifts = new T.InstancedMesh(new T.SphereGeometry(1, 14, 8), snow, 24)
  for (let i = 0; i < 24; i++) {
    part.position.set((i < 12 ? -1 : 1) * 5, -0.075, ((i % 12) - 5.5) * 1.1)
    part.rotation.set(0, 0.12 * Math.sin(i), 0)
    part.scale.set(0.51 + 0.14 * Math.cos(i), 0.25 + 0.09 * Math.sin(i * 1.7), 1.04)
    part.updateMatrix()
    drifts.setMatrixAt(i, part.matrix)
  }
  drifts.receiveShadow = drifts.castShadow = true
  yard.add(drifts)
  const paint = new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.18 })
  for (const [geo, items] of batches) {
    const mesh = new T.InstancedMesh(geo, paint, items.length)
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.castShadow = mesh.receiveShadow = true
    yard.add(mesh)
  }
}
