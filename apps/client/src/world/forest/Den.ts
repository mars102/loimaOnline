import { growl } from '../../systems/MovementAudio'
import * as T from 'three'
import { bearModel } from './Bear'
import type { Ground } from './Impacts'

export const denX = 21,
  denZ = -71
export const denDistance = (x: number, z: number) => Math.hypot(x - denX, z - denZ)
export function createDen(
  scene: T.Scene,
  ground: Ground,
  blood: (p: T.Vector3, d: T.Vector3, large: boolean) => void,
  free: (x: number, z: number, r: number) => boolean = () => true,
) {
  const { body, head, legs, marks, bellyHeight } = bearModel(scene, true)
  const mound = new T.Group()
  mound.name = 'Берлога'
  mound.position.set(denX, ground(denX, denZ), denZ)
  scene.add(mound)
  const ice = new T.MeshLambertMaterial({ color: 0xc9d9ed })
  const bark = new T.MeshLambertMaterial({ color: 0x44332a })
  const rock = new T.DodecahedronGeometry(1, 1)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const x = Math.cos(a) * 2.1,
      z = Math.sin(a) * 2.1
    const h = 0.35 + 0.86 * Math.max(0, -Math.sin(a)) + 0.16 * Math.sin(i * 7)
    for (const cap of [false, true]) {
      const m = new T.Mesh(rock, cap ? ice : bark)
      m.position.set(x, cap ? h * 0.36 : -0.15, z)
      m.scale.set(1 + 0.21 * Math.sin(i), cap ? h * 0.72 : h, 0.98)
      m.rotation.y = -a
      mound.add(m)
    }
  }
  const paws = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshLambertMaterial({ color: 0x566579 }),
    100,
  )
  paws.name = 'Медвежьи следы'
  const stamp = new T.Object3D()
  for (let i = 0; i < 20; i++) {
    const t = i / 19,
      x = 6 + 12 * t,
      z = -80 + 9 * t + Math.sin(t * 5) + (i % 2 ? 0.18 : -0.18)
    for (let n = 0; n < 5; n++) {
      const u = n === 0 ? x : x + 0.17 + (n - 2.5) * 0.035,
        v = n === 0 ? z : z + 0.05 - (n - 2.5) * 0.075
      stamp.position.set(u, ground(u, v) + 0.014, v)
      stamp.scale.set(n ? 0.04 : 0.15, 0.028, n ? 0.04 : 0.132)
      stamp.updateMatrix()
      paws.setMatrixAt(5 * i + n, stamp.matrix)
    }
  }
  scene.add(paws)
  const floor = new T.Mesh(
    new T.CircleGeometry(1.7, 36),
    new T.MeshBasicMaterial({ color: 0x231e21 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.12
  mound.add(floor)
  const lid = new T.Mesh(new T.SphereGeometry(1, 24, 10), ice)
  lid.scale.set(1.64, 0.19, 1.64)
  lid.position.y = 0.34
  mound.add(lid)
  let state: 'sleep' | 'fall' | 'fight' | 'return' | 'won' | 'lost' = 'sleep'
  let stride = 0,
    turnSide = 1,
    time = 0,
    hp = 100,
    cooldown = 0,
    nextAttack = 0,
    flash = 0
  const entry = new T.Vector3()
  function reset() {
    body.userData.dead = false
    state = 'sleep'
    time = cooldown = flash = 0
    hp = 100
    stride = 0
    head.rotation.set(0, 0, 0)
    legs.forEach((l) => (l.rotation.z = 0))
    lid.visible = true
    body.visible = false
    body.rotation.set(0, 0, 0, 'YXZ')
    body.position.set(denX, 0, denZ - 1.6)
    marks.forEach((m) => (m.visible = false))
  }
  reset()
  function hurt(amount: number, point: T.Vector3, dir: T.Vector3) {
    if (state !== 'fight') return
    hp = Math.max(0, hp - amount)
    marks.forEach((m) => (m.visible = true))
    blood(point, dir, true)
    flash = 0.16
    if (!hp) {
      body.userData.dead = true
      state = 'won'
      time = 0
    }
  }
  function update(
    p: T.Vector3,
    dt: number,
    enabled: boolean,
    attack: boolean,
    axe: boolean,
    damage: () => boolean,
  ) {
    time += dt
    cooldown = Math.max(0, cooldown - dt)
    flash = Math.max(0, flash - dt)
    const dist = denDistance(p.x, p.z)
    if (state === 'sleep' && enabled && dist < 1.46) {
      growl()
      state = 'fall'
      time = 0
      entry.copy(p)
      body.visible = true
      lid.visible = false
    }
    if (state === 'fall') {
      const drop = T.MathUtils.smoothstep(time, 0, 0.46),
        rise = T.MathUtils.smoothstep(time, 0.88, 2)
      p.lerpVectors(entry, mound.position, drop)
      p.y = mound.position.y + 1.69 - 1.19 * drop + 1.19 * rise
      p.z += rise * 5.55
      body.position.y = mound.position.y - 1.8 + 2.9 * T.MathUtils.smoothstep(time, 0.6, 1.95)
      body.rotation.y = -Math.PI / 2
      if (time >= 2) {
        state = 'fight'
        time = 0
        nextAttack = 1.6
        p.y = 1.69
      }
      return
    }
    if (state === 'won') {
      const t = T.MathUtils.smoothstep(time, 0, 0.7)
      body.rotation.x = -1.52 * t
      body.position.y = ground(body.position.x, body.position.z) + bellyHeight - 0.33 * t
      return
    }
    if (state === 'lost') {
      if (time > 4) reset()
      return
    }
    if (state !== 'fight' && state !== 'return') return
    const pos = body.position
    if (state === 'fight' && dist > 25) state = 'return'
    if (state === 'return' && dist < 22) {
      state = 'fight'
      nextAttack = time + 1
    }
    const retreat = state === 'return'
    const dx = (retreat ? denX : p.x) - pos.x,
      dz = (retreat ? denZ : p.z) - pos.z,
      d = Math.hypot(dx, dz)
    if (retreat && d < 0.5) {
      reset()
      return
    }
    const angle = Math.atan2(dz, dx)
    const clear = (heading: number, distance: number, r: number) => {
      for (let u = Math.min(0.32, distance); u <= distance; u += 0.32)
        if (!free(pos.x + Math.cos(heading) * u, pos.z + Math.sin(heading) * u, r)) return false
      return true
    }
    const blocked = !clear(angle, Math.min(d, 3.2), 0.42)
    const step = Math.min(
      Math.max(0, d - (retreat ? 0 : blocked ? 1 : 2.88)),
      dt * (retreat ? 2.45 : 3.85),
    )
    let heading = angle,
      moving = false
    if (step > 0) {
      for (let n = 0; n <= 12; n++) {
        const side = n % 2 ? turnSide : -turnSide
        const candidate = angle + side * Math.ceil(n / 2) * 0.32
        if (!clear(candidate, Math.min(d, 1.28), 0.75)) continue
        if (n) turnSide = side
        heading = candidate
        pos.x += Math.cos(candidate) * step
        pos.z += Math.sin(candidate) * step
        stride += step * 2.7
        moving = true
        break
      }
    }
    const delta = -heading - body.rotation.y
    body.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12))
    pos.y =
      ground(pos.x, pos.z) +
      (1 - T.MathUtils.smoothstep(denDistance(pos.x, pos.z), 2.1, 3.3)) * 0.45 +
      bellyHeight +
      (moving ? 0.048 * Math.sin(stride * 2) : 0.017 * Math.sin(time * 2.6))
    const swipe =
      retreat || blocked || d > 3.4 ? 0 : Math.max(0, 1 - Math.abs(time - nextAttack) / 0.36)
    body.rotation.z = 0.24 * swipe - flash
    head.rotation.z = -0.12 + 0.09 * Math.sin(time * 3) + swipe * 0.23 + flash
    head.rotation.y = 0.07 * Math.sin(stride)
    body.rotation.x = moving ? 0.055 * Math.cos(stride) : 0
    legs.forEach(
      (leg, i) =>
        (leg.rotation.z =
          (i % 2 ? swipe * 1.6 : 0) +
          (moving ? Math.sin(stride) : 0) * 0.45 * (i === 0 || i === 3 ? 1 : -1)),
    )
    if (retreat || blocked) return
    if (attack && cooldown === 0 && d <= 3.14) {
      cooldown = 0.48
      hurt(axe ? 35 : 18, pos.clone().setY(pos.y + 0.24), new T.Vector3(-dx, 0, -dz).normalize())
    }
    if (hp > 0 && time >= nextAttack && d < 3.06) {
      growl()
      nextAttack = time + 1.4
      if (damage()) {
        state = 'lost'
        time = 0
        body.visible = false
      }
    }
  }
  return {
    reset,
    update,
    fallen() {
      state = 'won'
      hp = 0
      time = 6
      body.visible = true
      body.userData.dead = true
    },
    get enemyHp() {
      return hp
    },
    get active() {
      return state === 'fight' || state === 'fall'
    },
    get falling() {
      return state === 'fall'
    },

    get target() {
      return state === 'fight' ? body : null
    },
    hit(obj: T.Object3D, pt: T.Vector3, dir: T.Vector3) {
      if (state !== 'fight' || !body.getObjectById(obj.id)) return false
      hurt(55, pt, dir)
      return true
    },
    hint(p: T.Vector3) {
      if (state === 'won' && time < 5) return 'Берлога · Медведь повержен'
      if (state === 'lost') return 'Медведь одолел тебя · Ты очнулся у будки'
      if (state === 'sleep' && denDistance(p.x, p.z) < 6) return 'Под снегом слышно рычание…'
      return ''
    },
  }
}
