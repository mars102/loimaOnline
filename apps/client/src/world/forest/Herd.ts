import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ground } from './Impacts'
import { lakeDistance } from './Lake'
import { trail } from '@loima/shared'

type Kind = 'Лиса' | 'Лось' | 'Кабан'
function model(kind: Kind) {
  const fox = kind === 'Лиса',
    moose = kind === 'Лось'
  const fur = fox ? 0xc95819 : moose ? 0x604536 : 0x413331,
    dark = 0x251c1b
  const parts: T.BufferGeometry[] = [],
    bones: T.Bone[] = []
  function joint(x: number, y: number, z: number) {
    const bone = new T.Bone()
    bone.position.set(x, y, z)
    if (bones.length) bones[0].add(bone)
    bones.push(bone)
    return bones.length - 1
  }
  function oval(
    b: number,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const g = new T.SphereGeometry(1, 10, 7)
    g.scale(w, h, d)
    g.rotateZ(angle)
    g.translate(x, y, z)
    const n = g.attributes.position.count,
      color = new T.Color(c)
    const colors = new T.BufferAttribute(new Float32Array(n * 3), 3)
    const ids = new T.BufferAttribute(new Uint16Array(n * 4), 4)
    const weights = new T.BufferAttribute(new Float32Array(n * 4), 4)
    for (let i = 0; i < n; i++) {
      colors.setXYZ(i, color.r, color.g, color.b)
      ids.setX(i, b)
      weights.setX(i, 1)
    }
    g.setAttribute('color', colors)
    g.setAttribute('skinIndex', ids)
    g.setAttribute('skinWeight', weights)
    parts.push(g)
  }
  const leg = moose ? 0.96 : fox ? 0.26 : 0.37,
    height = moose ? 0.45 : fox ? 0.143 : 0.33
  const y = leg + height * 0.58,
    length = moose ? 1.06 : fox ? 0.45 : 0.7
  joint(0, 0, 0)
  oval(0, fur, 0, y, 0, length, height, height * 0.79)
  oval(0, fur, length * 0.46, y + height * 0.19, 0, length * 0.55, height, height * 0.74)
  const head = joint(length * 0.73, y, 0)
  const hx = length * 1.12,
    hy = y + (moose ? 0.69 : fox ? 0.14 : 0)
  oval(
    head,
    fur,
    length * 0.87,
    (hy + y) * 0.5,
    0,
    height * 0.85,
    moose ? 0.62 : height,
    height * 0.62,
    -0.52,
  )
  oval(head, fur, hx, hy, 0, length * 0.32, height * 0.82, height * 0.6)
  oval(
    head,
    fox ? 0xf9dfb9 : 0x765540,
    hx + length * 0.22,
    hy - height * 0.4,
    0,
    length * 0.28,
    height * 0.42,
    height * 0.47,
    -0.25,
  )
  oval(
    head,
    dark,
    hx + length * 0.46,
    hy - height * 0.52,
    0,
    0.085 * length,
    0.24 * height,
    0.34 * height,
  )
  for (const s of [-1, 1]) {
    oval(
      head,
      dark,
      hx + 0.145 * length,
      hy + 0.12 * height,
      s * 0.53 * height,
      0.032 * length,
      0.034 * length,
      0.024 * length,
    )
    oval(
      head,
      fur,
      hx - length * 0.1,
      hy + height * 0.74,
      s * height * 0.42,
      0.056 * length,
      height * 0.48,
      0.18 * height,
      0.34,
    )
    if (moose) {
      oval(head, 0xb39973, hx - 0.1, hy + 0.46, s * 0.49, 0.25, 0.085, 0.48)
      for (let i = 0; i < 5; i++)
        oval(
          head,
          0xc3aa82,
          hx - 0.31 + i * 0.107,
          hy + 0.59,
          s * (0.42 + 0.104 * i),
          0.029,
          0.19 + Math.abs(i - 2) * 0.036,
          0.032,
          i * 0.19 - 0.46,
        )
    } else if (!fox)
      oval(head, 0xf5ebcf, hx + 0.2, hy - 0.102, s * 0.13, 0.018, 0.087, 0.019, -0.46)
    for (const end of [-1, 1]) {
      const x = length * 0.57 * end,
        z = s * height * 0.47
      const l = joint(x, leg, z)
      oval(l, fur, x, leg * 0.8, z, height * 0.31, leg * 0.49, height * 0.27)
      oval(l, dark, x, leg * 0.32, z, height * 0.18, leg * 0.31, height * 0.16)
      oval(l, dark, x + 0.023, 0.04, z, height * 0.24, 0.053, height * 0.21)
    }
  }
  if (fox) {
    oval(0, fur, -0.56, 0.31, 0, 0.32, 0.107, 0.099, 0.32)
    oval(0, 0xffeee0, -0.815, 0.22, 0, 0.12, 0.08, 0.08, 0.32)
  }
  const root = new T.SkinnedMesh(
    mergeGeometries(parts),
    new T.MeshLambertMaterial({ vertexColors: true }),
  )
  root.name = kind
  root.add(bones[0])
  root.bind(new T.Skeleton(bones))
  root.boundingSphere = new T.Sphere(new T.Vector3(0, y, 0), length * 2.35)
  return { root, leg, height, bones }
}
export function herd(
  scene: T.Scene,
  ground: Ground,
  free: (x: number, z: number, r: number) => boolean,
) {
  function spawn(kind: Kind, x: number, z: number) {
    const animal = model(kind)
    scene.add(animal.root)
    return { ...animal, x, z, phase: 0, turn: 0, angle: 0, fall: 0, panic: 0 }
  }
  const animals = [
    spawn('Лиса', 9, -74),
    spawn('Лиса', -21, -52),
    spawn('Лось', -30, -29),
    spawn('Лось', 14, 54),
    spawn('Кабан', -17, -68),
    spawn('Кабан', -20, -66),
    spawn('Кабан', -18, -64),
  ]
  function reset() {
    for (const a of animals) {
      a.root.position.set(a.x, ground(a.x, a.z), a.z)
      a.root.rotation.set(0, 0, 0, 'YXZ')
      a.root.userData.dead = false
      a.fall = a.panic = a.turn = 0
      a.root.visible = false
    }
  }
  reset()
  return {
    reset,
    get targets() {
      return animals.filter((a) => a.root.visible && !a.root.userData.dead).map((a) => a.root)
    },
    shot(p: T.Vector3) {
      for (const a of animals) if (a.root.position.distanceTo(p) < 34) a.panic = 5
    },
    hit(obj: T.Object3D) {
      const a = animals.find((a) => a.root === obj)
      if (!a || obj.userData.dead) return false
      obj.userData.dead = true
      return true
    },
    update(p: T.Vector3, dt: number, loud: boolean, stamp: (obj: T.Object3D) => void) {
      for (const a of animals) {
        const { root, bones } = a,
          pos = root.position,
          d = pos.distanceTo(p)
        root.visible = !root.userData.taken && d < 38
        if (!root.visible) continue
        if (root.userData.dead) {
          a.fall = Math.min(1, a.fall + dt * 1.8)
          root.rotation.x = a.fall * Math.PI * 0.5
          pos.y = ground(pos.x, pos.z) + a.height * 0.74 * a.fall
          continue
        }
        a.panic -= dt
        a.turn -= dt
        const flee = d < (loud ? 17 : 6) || a.panic > 0
        if (flee && a.turn < 1) {
          a.angle = Math.atan2(pos.z - p.z, pos.x - p.x) + Math.random() - 0.5
          a.turn = 1.5
        } else if (a.turn <= 0) {
          a.turn = 2 + Math.random() * 5
          a.angle = Math.atan2(a.z - pos.z, a.x - pos.x) + Math.random() * 3 - 1.5
        }
        const speed = flee ? 4.7 : a.turn > 2 ? 0.9 : 0
        const x = pos.x + Math.cos(a.angle) * dt * speed,
          z = pos.z + Math.sin(a.angle) * dt * speed
        if (free(x, z, 0.65) && lakeDistance(x, z) > 18 && Math.abs(trail(z) - x) > 4) {
          pos.set(x, ground(x, z), z)
          a.phase += dt * speed * 3.6
        } else {
          a.angle += 1.38
          a.turn = 1.3
        }
        const delta = -a.angle - root.rotation.y
        root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 7)
        bones[1].rotation.z = 0.08 * Math.sin(a.phase) + (speed ? 0 : -0.34)
        for (let i = 2; i < 6; i++)
          bones[i].rotation.z =
            (i === 2 || i === 5 ? 1 : -1) * Math.sin(a.phase) * (speed ? 0.44 : 0)
        if (speed) stamp(root)
      }
    },
  }
}
