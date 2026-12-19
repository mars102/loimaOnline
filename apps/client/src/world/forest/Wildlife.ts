import { forestStartZ } from '@loima/shared'
import * as T from 'three'
import { trail } from '@loima/shared'
import type { ForestTree } from './winter'
import type { Ground } from './Impacts'

type Species = 'Hare' | 'Squirrel' | 'Crow' | 'Grouse'

export function createWildlife(scene: T.Scene, trees: ForestTree[], ground: Ground) {
  const sphere = new T.SphereGeometry(1, 12, 8)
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
  function animal(kind: Species, home: T.Vector3, phase: number, tree?: ForestTree) {
    const root = new T.Group(),
      head = new T.Group(),
      limbs: T.Object3D[] = []
    root.name = kind
    root.rotation.order = 'YXZ'
    root.add(head)
    scene.add(root)
    const hare = kind === 'Hare',
      crow = kind === 'Crow',
      bird = !!tree
    const color = hare ? 0xd4d3c9 : crow ? 0x232332 : bird ? 0x8c6441 : 0xb44816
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
      if (!crow) {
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
          crow ? 0x11131b : 0x5d422e,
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
            crow ? 0x282938 : 0xc2a275,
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
      home,
      phase,
      radius,
      dead: false,
      fall: 0,
      velocity: new T.Vector3(),
      escape: new T.Vector3(),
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
    if (z > -78) {
      const home = new T.Vector3(x + side * 1.62, 0, z)
      list.push(animal(i % 2 ? 'Squirrel' : 'Hare', home, i * 1.73))
    }
    if (z === -77) {
      list.push(animal('Hare', new T.Vector3(x + 4, 0, -77), 2.6))
      list.push(animal('Squirrel', new T.Vector3(x - 4.1, 0, -76), 3.7))
    }
    const tx = z <= -73 ? (z === -77 ? -8 : 10) : x - side * 4
    let tree: ForestTree | undefined
    let best = Infinity
    for (const candidate of trees) {
      if (candidate.size <= 0.65 || perches.some((p) => p.tree === candidate)) continue
      const d = (candidate.x - tx) ** 2 + (candidate.z - z) ** 2
      if (d < best) {
        tree = candidate
        best = d
      }
    }
    if (!tree) continue
    const sign = tree.x > x ? -1 : 1
    const y = 2.15 + 0.28 * (i % 4)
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
  function reset() {
    for (const a of list) {
      a.dead = false
      a.root.userData.dead = false
      a.fall = a.rush = 0
      a.clock = a.phase
      a.root.position.copy(a.home)
      a.root.rotation.set(0, 0, 0, 'YXZ')
      for (const l of a.limbs) {
        l.rotation.x = l.rotation.z = 0
        if (a.bird) l.scale.y = 1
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
      root.visible = a.dead || p.distanceToSquared(pos) < 36 ** 2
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
      if (!root.visible && dt > 0) continue
      a.rush = Math.max(0, a.rush - dt)
      a.clock += dt * (a.rush > 0 ? 2.45 : 1)
      const t = a.clock
      a.head.rotation.y = 0.53 * Math.sin(t * 2.7)
      if (bird) {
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
        const angle = t * (a.hare ? 0.54 : 0.92)
        const speed = Math.abs(Math.cos(angle))
        const hop = Math.max(0, Math.sin(t * (a.hare ? 6.48 : 11.04))) * speed
        pos.x = home.x + Math.sin(angle) * 1.25
        pos.z = home.z + 0.51 * Math.cos(angle)
        const run =
          T.MathUtils.smoothstep(4 - a.rush, 0, 1.15) * T.MathUtils.smoothstep(a.rush, 0, 2.1)
        pos.addScaledVector(a.escape, run)
        pos.y = ground(pos.x, pos.z) + 0.193 + hop * (a.hare ? 0.25 : 0.095)
        root.rotation.y = Math.atan2(0.51 * Math.sin(angle), 1.25 * Math.cos(angle))
        if (a.rush > 2.9) root.rotation.y = Math.atan2(-a.escape.z, a.escape.x)
        root.rotation.z = hop * 0.16
        a.tail.rotation.z = 0.22 * Math.sin(t * 6)
        limbs.forEach((foot, i) => (foot.rotation.z = (i % 2 ? 1 : -1) * hop * 0.89))
      }
    }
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
          a.rush = 4
          a.escape.copy(a.root.position).sub(p)
          a.escape.y = 0
          a.escape.setLength(1.7)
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
        if (a.bird) l.scale.y = 1
      }
      return true
    },
  }
}
