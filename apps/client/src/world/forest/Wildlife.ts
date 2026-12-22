import { lakeDistance } from './Lake'
import { snowHoles } from './SnowHoles'
import { forestStartZ } from '@loima/shared'
import * as T from 'three'
import { trail } from '@loima/shared'
import type { ForestTree } from './winter'
import { doorZ } from '../cabin/cabin'
import type { Ground } from './Impacts'

type Species = 'Hare' | 'Squirrel' | 'Crow' | 'Grouse' | 'Partridge'

export function createWildlife(
  scene: T.Scene,
  trees: ForestTree[],
  ground: Ground,
  snow?: (tree: ForestTree, height: number) => void,
  flutter?: () => void,
  batchAnimals = false,
) {
  const sphere = new T.SphereGeometry(1, 8, 6)
  const colors = new Map<number, T.MeshLambertMaterial>()
  function oval(
    parent: T.Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!colors.has(c)) colors.set(c, new T.MeshLambertMaterial({ color: c }))
    const m = new T.Mesh(sphere, colors.get(c))
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const dark = 0x17151a,
    white = 0xfef5e2
  let birdCount = 0
  function animal(
    kind: Species,
    home: T.Vector3,
    phase: number,
    tree?: ForestTree,
    flushDistance = 8,
  ) {
    const root = new T.Group(),
      head = new T.Group(),
      limbs: T.Object3D[] = []
    root.name = kind
    if (tree || kind === 'Partridge') root.scale.setScalar(1.28)
    root.rotation.order = 'YXZ'
    root.add(head)
    scene.add(root)
    const hare = kind === 'Hare',
      crow = kind === 'Crow',
      partridge = kind === 'Partridge',
      bird = !!tree || partridge
    const color = partridge
      ? 0xeff3f7
      : hare
        ? 0xd4d3c9
        : crow
          ? 0x232332
          : bird
            ? 0x8c6441
            : 0xb44816
    const belly = bird && crow ? 0x333241 : white
    const radius = hare ? 0.14 : bird ? 0.112 : 0.098
    oval(root, color, 0, 0, 0, hare ? 0.284 : 0.22, radius * 1.14, radius)
    oval(root, belly, 0.047, -radius * 0.49, 0, 0.165, radius * 0.7, radius * 0.86)
    head.position.set(hare ? 0.206 : 0.161, hare ? 0.135 : 0.105, 0)
    oval(head, color, 0, 0, 0, 0.111, 0.104, 0.096)
    const tail = new T.Group()
    root.add(tail)
    tail.position.x = hare ? -0.244 : -0.165
    if (bird) {
      oval(head, dark, 0.116, -0.014, 0, crow ? 0.102 : 0.056, 0.029, 0.035).rotation.z = -0.12
      oval(tail, crow ? dark : 0x594233, -0.117, 0.01, 0, 0.172, 0.037, 0.086).rotation.z = -0.21
      if (partridge) {
        oval(head, 0xb5311f, 0.048, 0.048, 0, 0.035, 0.012, 0.095)
      } else if (!crow) {
        oval(head, 0x382a23, 0.061, -0.053, 0, 0.051, 0.056, 0.073)
        oval(head, color, -0.039, 0.094, 0, 0.031, 0.067, 0.035).rotation.z = 0.62
      }
    } else {
      oval(head, white, 0.069, -0.041, 0, 0.069, 0.053, 0.069)
      oval(head, dark, 0.132, -0.029, 0, 0.017, 0.014, 0.021)
      if (hare) oval(tail, white, -0.044, 0.048, 0, 0.077, 0.068, 0.07)
      else {
        oval(tail, 0x873215, -0.089, 0.079, 0, 0.094, 0.207, 0.082).rotation.z = 0.68
        oval(tail, color, -0.231, 0.224, 0, 0.184, 0.104, 0.096).rotation.z = -0.37
        oval(tail, 0xd66a25, -0.365, 0.218, 0, 0.076, 0.119, 0.065).rotation.z = -0.48
      }
    }
    for (const s of [-1, 1]) {
      oval(head, dark, 0.045, 0.02, 0.081 * s, 0.022, 0.023, 0.013)
      oval(head, white, 0.054, 0.028, 0.093 * s, 0.006, 0.006, 0.004)
      if (bird) {
        const wing = new T.Group()
        wing.position.set(0.03, 0.054, 0.075 * s)
        root.add(wing)
        limbs.push(wing)
        oval(
          wing,
          partridge ? 0xd7e1ed : crow ? 0x11131b : 0x5d422e,
          -0.063,
          -0.059,
          0.028 * s,
          0.194,
          0.085,
          0.044,
        ).rotation.z = 0.11
        for (let i = 0; i < 4; i++)
          oval(
            wing,
            partridge ? white : crow ? 0x282938 : 0xc2a275,
            -0.18 + i * 0.06,
            -0.068,
            0.064 * s,
            0.012,
            0.048,
            0.009,
          ).rotation.z = 0.52
        oval(root, dark, 0, -0.139, 0.038 * s, 0.013, 0.067, 0.011)
      } else {
        const length = hare ? 0.149 : 0.066
        oval(head, color, -0.062, length + 0.04, 0.05 * s, 0.043, length, 0.029).rotation.z = 0.29
        oval(
          head,
          hare ? dark : 0x572717,
          -0.062 - length * 0.27,
          0.04 + 1.85 * length,
          0.05 * s,
          0.027,
          0.039,
          0.023,
        ).rotation.z = 0.29
        oval(
          head,
          0xc38978,
          -0.038,
          length + 0.04,
          0.062 * s,
          0.017,
          length * 0.76,
          0.016,
        ).rotation.z = 0.29
        oval(root, color, -0.136, -0.034, 0.082 * s, 0.121, 0.121, 0.072)
        for (const end of [-1, 1]) {
          const foot = oval(root, color, 0.144 * end, -0.155, 0.067 * s, 0.091, 0.044, 0.038)
          limbs.push(foot)
        }
      }
    }
    return {
      root,
      head,
      tail,
      limbs,
      tree,
      bird,
      hare,
      partridge,
      flushDistance,
      hole: partridge ? birdCount++ : -1,
      wait: 0,
      retry: 0,
      speed: 0,
      target: home.clone(),
      rest: 0,
      home,
      phase,
      radius,
      dead: false,
      fall: 0,
      velocity: new T.Vector3(),
      origin: new T.Vector3(),
      rush: 0,
      clock: phase,
    }
  }
  const list: ReturnType<typeof animal>[] = []
  const perches: { branch: T.Group; tree: ForestTree }[] = []
  for (const [i, z] of [
    -7,
    -18,
    -29,
    -42,
    -53,
    -64,
    -73,
    -77,
    -86,
    -90,
    ...Array.from({ length: 9 }, (_, i) => forestStartZ - 10 - i * 18),
  ].entries()) {
    const side = i % 2 ? 1 : -1
    const x = trail(z)
    const depth = 7 + ((i * 17) % 37)
    const home = new T.Vector3(x + side * depth, 0, z)
    for (
      let n = 0;
      n < 70 &&
      (lakeDistance(home.x, home.z) < 19 ||
        trees.some((t) => (home.x - t.x) ** 2 + (home.z - t.z) ** 2 < 2.95 ** 2));
      n++
    )
      home.x += side * 0.75
    list.push(animal(i % 2 ? 'Squirrel' : 'Hare', home, i * 1.73))
    const near = i % 3 !== 1 || i === 10
    const tx = x - side * (near ? 4.3 : 12 + ((i * 19) % 23))
    let tree: ForestTree | undefined
    let best = Infinity
    for (const candidate of trees) {
      if (
        (!near && trees.length > 2 && Math.abs(candidate.x - trail(candidate.z)) < 6) ||
        candidate.size <= 0.65 ||
        perches.some((p) => p.tree === candidate)
      )
        continue
      const d = (candidate.x - tx) ** 2 + (candidate.z - z) ** 2
      if (d < best) {
        tree = candidate
        best = d
      }
    }
    if (!tree) continue
    const sign = tree.x > trail(tree.z) ? -1 : 1
    const y = 1.94 + 0.28 * (i % 4)
    const branch = new T.Group()
    scene.add(branch)
    branch.name = 'Snowy branch'
    branch.position.set(tree.x, y, tree.z)
    branch.scale.x = 1.55
    oval(branch, 0x4e392d, 0.78 * sign, 0, 0, 0.94, 0.068, 0.072).rotation.z = sign * 0.08
    oval(branch, 0xe8f0fc, 0.83 * sign, 0.072, 0, 0.82, 0.055, 0.092).rotation.z = sign * 0.08
    oval(branch, 0x4e392d, 1.26 * sign, 0.04, -0.16, 0.33, 0.033, 0.036).rotation.y = sign * 0.65
    perches.push({ branch, tree })
    list.push(
      animal(
        i % 2 ? 'Grouse' : 'Crow',
        new T.Vector3(tree.x + 2.06 * sign, y + 0.35, tree.z),
        i * 0.93,
        tree,
      ),
    )
  }

  for (let i = 0; i < 12; i++) {
    const z = forestStartZ - 15 - i * 20
    const side = i % 2 ? 1 : -1
    for (let j = 0; j < 3; j++) {
      const depth = i % 3 === 2 ? 9 + j : 2.1 + j * 0.34
      const bz = z + j * 1.3
      const home = new T.Vector3(trail(bz) + side * depth, 0, bz)
      if (trees.some((t) => Math.hypot(home.x - t.x, home.z - t.z) < 0.6)) continue
      list.push(animal('Partridge', home, i + j * 0.61))
    }
  }

  // Cover the clearing on both sides, away from the approach and the door.
  for (const [x, z] of [
    [6, doorZ + 4],
    [-7, doorZ + 7],
    [9, doorZ - 6],
    [-2, doorZ - 9],
  ]) {
    for (let j = 0; j < 3; j++) {
      const home = new T.Vector3(x + j * 0.74, 0, z + Math.sin(j * 3.8) * 1.3)
      if (!trees.some((t) => (t.x - home.x) ** 2 + (t.z - home.z) ** 2 < 0.49))
        list.push(animal('Partridge', home, Math.abs(x) + j, undefined, 5))
    }
  }
  // Keep the articulated originals for hit testing, but draw all visible ovals in one batch.
  function batchWildlife() {
    const hidden = new T.MeshLambertMaterial({ visible: false })
    let count = 0
    const models = list.map(({ root }) => {
      const parts: { mesh: T.Mesh; color: T.Color }[] = []
      root.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          parts.push({ mesh: obj, color: obj.material.color })
          obj.material = hidden
          count++
        }
      })
      return { root, parts }
    })
    const batch = new T.InstancedMesh(sphere, new T.MeshLambertMaterial(), count)
    batch.name = 'Forest wildlife'
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.setColorAt(0, new T.Color())
    batch.instanceColor!.setUsage(T.DynamicDrawUsage)
    scene.add(batch)
    return () => {
      let i = 0
      for (const { root, parts } of models) {
        if (!root.visible) continue
        root.updateMatrixWorld(true)
        for (const { mesh, color } of parts) {
          batch.setColorAt(i, color)
          batch.setMatrixAt(i++, mesh.matrixWorld)
        }
      }
      batch.count = i
      batch.instanceMatrix.needsUpdate = batch.instanceColor!.needsUpdate = true
    }
  }
  const draw = batchAnimals ? batchWildlife() : undefined
  const holes = snowHoles(scene, ground, birdCount)
  const pellets = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ color: 0x49301e }),
    384,
  )
  pellets.name = 'Animal droppings'
  scene.add(pellets)
  let cursor = 0
  const pellet = new T.Object3D()
  function droppings(pos: T.Vector3) {
    for (let i = 0; i < 8; i++) {
      const x = pos.x + (Math.random() - 0.5) * 0.24,
        z = pos.z + (Math.random() - 0.5) * 0.21
      const size = 0.018 + Math.random() * 0.013
      pellet.position.set(x, ground(x, z) + size * 0.58, z)
      pellet.scale.set(size * 1.32, size * 0.85, size)
      pellet.rotation.y = Math.random() * Math.PI
      pellet.updateMatrix()
      pellets.setMatrixAt(cursor, pellet.matrix)
      cursor = (cursor + 1) % pellets.instanceMatrix.count
      pellets.count = Math.min(pellets.count + 1, pellets.instanceMatrix.count)
    }
    pellets.instanceMatrix.needsUpdate = true
    pellets.boundingSphere = null
  }

  type Animal = ReturnType<typeof animal>
  function route(a: Animal, threat?: T.Vector3) {
    const pos = a.root.position
    const heading = threat
      ? Math.atan2(pos.z - threat.z, pos.x - threat.x)
      : Math.atan2(a.home.z - pos.z, a.home.x - pos.x)
    for (let i = 0; i < 10; i++) {
      const angle =
        threat && i === 9
          ? pos.x < trail(pos.z)
            ? Math.PI
            : 0
          : heading + (Math.random() - 0.5) * (threat ? 2.8 : 6.28)
      const length = (a.partridge ? 12 : threat ? 6 : 2) + Math.random() * 5
      const dx = Math.cos(angle) * length,
        dz = Math.sin(angle) * length
      const x = pos.x + dx,
        z = pos.z + dz
      if (
        !a.partridge &&
        (Math.abs(x - trail(z)) < 4 || (x - trail(z)) * (pos.x - trail(pos.z)) < 0)
      )
        continue
      if (lakeDistance(x, z) < 18) continue
      if (!threat && Math.hypot(x - a.home.x, z - a.home.z) > 13) continue
      if (
        trees.some((tree) => {
          if (a.partridge) return (tree.x - x) ** 2 + (tree.z - z) ** 2 < 0.5
          const tx = tree.x - pos.x,
            tz = tree.z - pos.z
          const u = T.MathUtils.clamp((tx * dx + tz * dz) / (length * length), 0, 1)
          return (tx - u * dx) ** 2 + (tz - u * dz) ** 2 < 0.32
        })
      )
        continue
      a.target.set(x, ground(x, z), z)
      a.origin.copy(pos)
      a.root.rotation.y = Math.atan2(-dz, dx)
      a.speed = (threat ? 5 : 1.6) + Math.random() * 1.7
      return true
    }
    a.wait = 0.6
    return false
  }
  function scare(a: Animal, p: T.Vector3) {
    if (a.rush || a.dead || a.retry > 0) return
    if (!a.tree && !route(a, p)) {
      a.retry = 0.4
      return
    }
    a.rush = 4
    if (a.bird) flutter?.()
    if (a.partridge) {
      const { x, z } = a.root.position
      snow?.({ x, z, size: 0.21 }, ground(x, z))
    }
  }
  function reset() {
    holes.reset()
    pellets.count = cursor = 0
    for (const a of list) {
      a.dead = false
      a.root.userData.dead = false
      a.retry = a.fall = a.rush = 0
      a.speed = 0
      a.wait = 0.5 + (a.phase % 2)
      a.rest = 10 + Math.random() * 20
      a.clock = a.phase
      if (!a.bird) droppings(a.home)
      if (a.partridge) holes.place(a.hole, a.home.x, a.home.z)
      a.root.position.copy(a.home)
      a.root.rotation.set(0, 0, 0, 'YXZ')
      for (const l of a.limbs) {
        l.rotation.x = l.rotation.z = 0
        if (a.bird) {
          l.scale.y = 1
          l.position.z = Math.sign(l.position.z) * 0.075
        }
      }
    }
    for (const { branch } of perches) branch.children[1].visible = true
    update(new T.Vector3(), 0)
  }
  function update(p: T.Vector3, dt: number) {
    for (const { branch } of perches)
      branch.visible = branch.position.distanceToSquared(p) < 36 ** 2
    for (const a of list) {
      const { root, home, bird, limbs } = a
      const pos = root.position
      const nearby = p.distanceToSquared(pos) < (bird ? 24 : 29) ** 2
      root.visible =
        !root.userData.taken && nearby && (!a.partridge || a.dead || a.rush > 0 || a.speed > 0)
      if (a.dead) {
        if (a.fall >= 1.55) continue
        a.fall += dt
        a.velocity.y -= 9.81 * dt
        pos.addScaledVector(a.velocity, dt)
        const floor = ground(pos.x, pos.z) + a.radius * 0.83
        if (pos.y <= floor) {
          pos.y = floor
          a.velocity.set(0, 0, 0)
        }
        root.rotation.x = T.MathUtils.smoothstep(a.fall, 0, 0.43) * 1.57
        root.rotation.z = 0.36 * Math.sin(Math.min(1, a.fall / 0.42) * Math.PI)
        continue
      }
      if (!nearby && dt > 0 && !a.rush && !a.speed) continue
      a.retry -= dt
      a.rush = Math.max(0, a.rush - dt)
      a.clock += dt * (a.rush > 0 ? 2.45 : 1)
      const t = a.clock
      a.head.rotation.y = 0.53 * Math.sin(t * 2.7)
      if (
        dt > 0 &&
        !a.tree &&
        (pos.x - p.x) ** 2 + (pos.z - p.z) ** 2 < (a.partridge ? a.flushDistance : 6) ** 2
      )
        scare(a, p)
      if (a.partridge) {
        const elapsed = 4 - a.rush
        const u = Math.min(1, elapsed / 3.5)
        const lift = Math.sin(u * Math.PI) ** 0.62
        const dive = T.MathUtils.smoothstep(elapsed, 3.55, 3.96)
        if (a.speed) {
          pos.lerpVectors(a.origin, a.target, u)
          if (u === 1) {
            holes.leave(a.origin.x, a.origin.z)
            holes.place(a.hole, pos.x, pos.z)
            snow?.({ x: pos.x, z: pos.z, size: 0.13 }, ground(pos.x, pos.z))
            a.speed = 0
          }
        }
        root.visible = nearby && a.rush > 0
        pos.y =
          ground(pos.x, pos.z) +
          0.18 +
          lift * 4.1 -
          0.58 * (1 - T.MathUtils.smoothstep(elapsed, 0, 0.14) + dive)
        root.rotation.z = lift * (0.5 - u) - dive * 0.86
        limbs.forEach((wing, i) => {
          wing.scale.y = 1 + lift * 3
          wing.position.z = (i ? 1 : -1) * (0.075 + lift * 0.19)
          wing.rotation.x = (i ? -1 : 1) * lift * (1.55 + Math.sin(t * 13) * 0.95)
        })
      } else if (bird) {
        const flight = Math.sin((Math.PI * a.rush) / 4)
        pos.copy(home)
        pos.y += flight * 2.6
        pos.z += flight * 3.1
        pos.x += flight * (a.phase % 2 < 1 ? 1 : -1) * 1.4
        root.rotation.y = (home.x > trail(home.z) ? Math.PI : 0) + 0.16 * Math.sin(t)
        for (const [i, wing] of limbs.entries()) {
          wing.scale.y = 1 + flight * 2.35
          wing.rotation.x = flight * (i ? -1 : 1) * (1.36 + Math.sin(t * 9) * 0.95)
        }
      } else {
        a.wait -= dt
        a.rest -= dt
        if (!a.speed && a.wait <= 0) route(a)
        const dx = a.target.x - pos.x,
          dz = a.target.z - pos.z
        const length = Math.hypot(dx, dz)
        const step = Math.min(length, a.speed * dt)
        if (step > 0) {
          pos.x += (dx * step) / length
          pos.z += (dz * step) / length
          if (step === length) {
            a.speed = 0
            a.wait = 0.6 + Math.random() * 3
            if (a.rest <= 0) {
              droppings(pos)
              a.rest = 30 + Math.random() * 40
            }
          }
        }
        const hop = a.speed ? Math.abs(Math.sin(t * (a.hare ? 7 : 11))) : 0
        pos.y = ground(pos.x, pos.z) + 0.193 + hop * (a.hare ? 0.25 : 0.095)
        root.rotation.z = hop * 0.16
        a.tail.rotation.z = 0.22 * Math.sin(t * 6)
        limbs.forEach((foot, i) => (foot.rotation.z = (i % 2 ? 1 : -1) * hop * 0.89))
      }
    }
    draw?.()
  }
  reset()
  return {
    update,
    reset,
    get branches() {
      return perches.filter((p) => p.branch.visible)
    },
    get targets() {
      return list.filter((a) => !a.dead && a.root.visible).map((a) => a.root)
    },
    shot(p: T.Vector3, tree?: ForestTree) {
      for (const perch of perches) if (perch.tree === tree) perch.branch.children[1].visible = false
      for (const a of list)
        if (
          !a.dead &&
          !a.rush &&
          (a.root.position.distanceTo(p) < 11 || (tree && a.tree === tree))
        ) {
          scare(a, p)
        }
    },
    hit(obj: T.Object3D, direction: T.Vector3) {
      const a = list.find((v) => !v.dead && v.root.getObjectById(obj.id))
      if (!a) return false
      a.dead = a.root.userData.dead = true
      a.velocity.copy(direction).multiplyScalar(0.88)
      a.velocity.y = 0.69
      for (const l of a.limbs) {
        l.rotation.x = l.rotation.z = 0
        if (a.bird) {
          l.scale.y = 1
          l.position.z = Math.sign(l.position.z) * 0.075
        }
      }
      return true
    },
  }
}
