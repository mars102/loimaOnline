import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { forestStartZ, trail } from '@loima/shared'
import type { ForestTree } from './winter'
import { branchRustle } from '../../systems/MovementAudio'

// One shared, metre-long bough. Stretch only along its axis to reach the track.
function bough() {
  const parts: T.BufferGeometry[] = []
  const up = new T.Vector3(0, 1, 0)
  function twig(a: T.Vector3, b: T.Vector3, r: number, color: number) {
    const axis = b.clone().sub(a)
    const g = new T.CylinderGeometry(r * 0.24, r, axis.length(), 6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
    const mid = a.clone().lerp(b, 0.5)
    g.translate(mid.x, mid.y, mid.z)
    const rgb = new T.Color(color)
    const colors = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b)
    g.setAttribute('color', colors)
    parts.push(g)
  }
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  twig(v(0, 0.62, 0), v(0.65, 0.12, 0), 0.064, 0x48352a)
  twig(v(0.64, 0.13, 0), v(1, 0, 0), 0.032, 0x574433)
  for (let i = 0; i < 15; i++) {
    const x = 0.24 + i * 0.047,
      y = x < 0.65 ? 0.62 - 0.77 * x : (1 - x) * 0.35
    const side = i % 2 ? 1 : -1
    const a = v(x, y, 0),
      b = v(
        x + 0.1,
        y - 0.09 + 0.104 * Math.sin(i * 2.7),
        side * (0.14 + 0.14 * Math.sin(i * 1.4) ** 2),
      )
    twig(a, b, 0.026, 0x382d24)
    for (let j = 0; j < 6; j++) {
      const p = a.clone().lerp(b, j / 6)
      twig(
        p,
        v(p.x + 0.052, p.y - 0.06 - 0.047 * Math.cos(j * 2), p.z + side * 0.07),
        0.021,
        j % 2 ? 0x20463d : 0x17342e,
      )
    }
    twig(
      v(x, y + 0.045, 0),
      v(b.x + 0.018, b.y + 0.045, b.z),
      0.038 + 0.013 * Math.sin(i * 2.1),
      0xdbeaf9,
    )
  }
  return new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
}

export function createBranches(
  scene: T.Scene,
  trees: ForestTree[],
  shed: (p: T.Vector3, velocity: T.Vector3) => void,
) {
  const model = bough()
  const branches: Array<{ mesh: T.Mesh; side: number; age: number; force: number }> = []
  for (const [i, d] of [8, 30, 49, 65, 91, 113, 128, 153, 176, 197, 211, 228].entries()) {
    const side = i % 2 ? 1 : -1
    const target = forestStartZ - d
    let best = Infinity,
      anchor: ForestTree | undefined
    for (const tree of trees) {
      const offset = side * (tree.x - trail(tree.z))
      if (offset < 3 || offset > 6 || tree.size < 0.65) continue
      const score = Math.abs(target - tree.z) + 0.35 * Math.abs(offset - 4)
      if (score < best) {
        best = score
        anchor = tree
      }
    }
    if (!anchor || best > 5) continue
    const mesh = model.clone()
    mesh.name = 'Нависшая ветка'
    mesh.position.set(anchor.x, 1.51 + 0.035 * Math.sin(i), anchor.z)
    mesh.scale.x = Math.abs(anchor.x - trail(anchor.z)) + 0.34
    mesh.rotation.y = side > 0 ? Math.PI : 0
    scene.add(mesh)
    branches.push({ mesh, side, age: Infinity, force: 0 })
  }
  function reset() {
    for (const branch of branches) {
      branch.age = Infinity
      branch.mesh.rotation.y = branch.side > 0 ? Math.PI : 0
    }
  }
  function update(p: T.Vector3, yaw: number, speed: number, dt: number) {
    let kick = 0
    const vx = -Math.sin(yaw) * speed,
      vz = -Math.cos(yaw) * speed
    for (const b of branches) {
      const { mesh, side } = b
      b.age += dt
      const ahead = (mesh.position.z - p.z) * Math.sign(vz)
      const along = (mesh.position.x - p.x) * side
      if (
        b.age > 1.3 &&
        Math.abs(vz) > 1 &&
        ahead >= -0.25 &&
        ahead < 0.52 &&
        along > 0 &&
        along < mesh.scale.x + 0.18
      ) {
        b.age = 0
        b.force = Math.sign(vz) * Math.min(1, Math.abs(speed) / 12)
        shed(new T.Vector3(p.x, mesh.position.y + 0.09, mesh.position.z), new T.Vector3(vx, 0, vz))
        branchRustle(Math.abs(b.force))
      }
      if (b.age > 1) {
        if (b.age - dt <= 1) mesh.rotation.y = side > 0 ? Math.PI : 0
        continue
      }
      const wave = Math.sin(b.age * 17) * Math.exp(-5 * b.age)
      mesh.rotation.y = (side > 0 ? Math.PI : 0) + side * b.force * wave * 0.32
      if (speed !== 0) kick += side * b.force * 0.18 * wave
    }
    return kick
  }
  return { reset, update }
}
