import type { VillageKit } from './types'
import { elevation } from './terrain'
import * as T from 'three'

export function market({
  scene,
  mesh,
  box,
  flat,
  mat,
  obstacles,
}: Pick<VillageKit, 'scene' | 'mesh' | 'box' | 'flat' | 'mat' | 'obstacles'>) {
  const road = new T.Group()
  scene.add(road)
  road.position.z = 3.8
  road.rotation.y = 0.45
  function place(x: number, z: number, w: number, d: number, angle = 0) {
    const g = new T.Group()
    road.add(g)
    g.position.set(x, 0, z)
    g.rotation.y = angle
    const p = g.localToWorld(new T.Vector3())
    g.position.y = elevation(p.x, p.z)
    obstacles.push({ x: p.x, z: p.z, w, d, angle: angle + 0.45 })
    return g
  }
  const rubber = flat('#242527'),
    silver = flat('#979a96'),
    ivory = flat('#ede4ca')
  const glass = flat('#293948'),
    wood = mat('#916641', 'wood'),
    steel = flat('#55534e')
  function van(x: number, z: number, bus: boolean) {
    const length = bus ? 5.55 : 4.5,
      nose = length / 2
    const g = place(x, z, 2.04, length, Math.PI / 2 + (bus ? -0.27 : 0.025))
    const paint = flat(bus ? '#d49737' : '#a6b0a7')
    function panel(
      w: number,
      h: number,
      d: number,
      y: number,
      z: number,
      m: T.Material,
      r: number,
    ) {
      const shape = new T.Shape(),
        a = w / 2,
        b = h / 2
      shape.moveTo(-a + r, -b)
      shape.lineTo(a - r, -b)
      shape.quadraticCurveTo(a, -b, a, -b + r)
      shape.lineTo(a, b - r)
      shape.quadraticCurveTo(a, b, a - r, b)
      shape.lineTo(-a + r, b)
      shape.quadraticCurveTo(-a, b, -a, b - r)
      shape.lineTo(-a, -b + r)
      shape.quadraticCurveTo(-a, -b, -a + r, -b)
      const geo = new T.ExtrudeGeometry(shape, {
        depth: d,
        bevelSegments: 3,
        bevelSize: 0.034,
        bevelThickness: 0.045,
      })
      mesh(geo, m, g).position.set(0, y, z - d / 2)
    }
    const hood = bus ? 0.61 : 0.09
    panel(1.92, 0.93, length, 0.99, 0, paint, 0.12)
    panel(1.88, 0.97, length - hood, 1.81, -hood / 2, paint, 0.18)
    panel(1.81, 0.11, length - hood - 0.09, 2.31, -hood / 2, bus ? paint : ivory, 0.055)
    panel(1.69, 0.55, 0.055, 1.83, nose - hood + 0.04, glass, 0.08)
    box(1.94, 0.13, 0.16, 0, 0.53, nose + 0.09, rubber, g)
    box(bus ? 1.84 : 0.85, 0.38, 0.09, 0, 0.84, nose + 0.05, rubber, g)
    box(0.53, 0.12, 0.04, 0, 0.56, nose + 0.19, ivory, g)
    for (const s of [-1, 1]) {
      for (const [radius, depth, m] of [
        [0.155, 0.13, steel],
        [0.116, 0.16, ivory],
      ] as const) {
        const lamp = mesh(new T.CylinderGeometry(radius, radius, depth, 20), m, g)
        lamp.rotation.x = Math.PI / 2
        lamp.position.set(0.66 * s, 1.04, nose + 0.04)
      }
      for (const end of [-1, 1]) {
        for (const [radius, depth, m] of [
          [0.405, 0.29, rubber],
          [0.235, 0.31, steel],
          [0.11, 0.34, silver],
        ] as const) {
          const wheel = mesh(new T.CylinderGeometry(radius, radius, depth, 28), m, g)
          wheel.rotation.z = Math.PI / 2
          wheel.position.set(s * 0.89, 0.41, end * (nose - 0.84))
        }
      }
      const step = (length - hood - 0.2) / 4
      for (let j = 0; j < 4; j++) {
        const dz = -nose + 0.1 + step * (j + 0.5)
        box(0.04, 0.59, step - 0.085, 0.977 * s, 1.825, dz, rubber, g)
        box(0.05, 0.52, step - 0.15, 0.981 * s, 1.825, dz, glass, g)
        box(0.021, 0.055, 0.15, 1.005 * s, 1.33, dz - 0.27, steel, g)
      }
      box(0.3, 0.045, 0.045, 1.09 * s, 1.52, nose - hood - 0.22, rubber, g)
      box(0.105, 0.235, 0.16, 1.2 * s, 1.64, nose - hood - 0.22, rubber, g)
      box(0.15, 0.23, 0.09, 0.79 * s, 0.94, -nose - 0.05, flat('#a62f1d'), g)
    }
  }
  van(-11.8, 3.55, false)
  van(-21, -5.95, true)
  const stall = place(-23, -10.15, 3.2, 6.1)
  const canvas = flat('#564943')
  box(0.1, 2.33, 6, -1.55, 1.16, 0, canvas, stall)
  box(3.55, 0.105, 6.38, 0, 2.34, 0, canvas, stall).rotation.z = 0.085
  for (const z of [-3, 0, 3]) box(0.065, 2.48, 0.065, 1.54, 1.24, z, steel, stall)
  for (const z of [-1.52, 1.52]) {
    box(1.15, 0.095, 2.63, 1.05, 0.86, z, wood, stall)
    for (const x of [0.61, 1.48])
      for (const a of [-0.87, 0.87]) box(0.08, 0.095, 1.23, x, 0.44, z, wood, stall).rotation.x = a
    for (let i = 0; i < 4; i++) {
      const dz = z - 0.96 + i * 0.64
      box(0.76, 0.19, 0.59, 1.05, 1, dz, wood, stall)
      for (let j = 0; j < 6; j++)
        box(
          0.18,
          0.13,
          0.14,
          0.84 + 0.21 * (j % 3),
          1.12,
          dz + (j < 3 ? -0.1 : 0.1),
          [ivory, silver, canvas][i % 3],
          stall,
        )
    }
  }
  const post = place(-16.5, 6.6, 0.13, 0.13)
  box(0.07, 2.72, 0.07, 0, 1.36, 0, steel, post)
  const board = new T.Group()
  post.add(board)
  board.rotation.y = Math.PI / 2
  box(0.69, 0.98, 0.06, 0, 2.55, 0, flat('#185397'), board)
  box(0.55, 0.55, 0.035, 0, 2.67, 0.04, ivory, board)
  box(0.42, 0.23, 0.025, 0, 2.67, 0.07, rubber, board)
  box(0.34, 0.1, 0.02, 0, 2.71, 0.09, ivory, board)
  for (const x of [-0.13, 0.13]) box(0.065, 0.065, 0.02, x, 2.54, 0.09, rubber, board)
}
