import * as T from 'three'
import type { ForestTree } from './winter'
import { doorZ } from '../cabin/cabin'

export function createCamp(
  scene: T.Scene,
  bike: T.Group,
  doorX: number,
  trees: ForestTree[],
  free: (x: number, z: number, r: number) => boolean,
) {
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    lit = false,
  ) {
    const m = new T.Mesh(
      geo,
      lit
        ? new T.MeshBasicMaterial({ color, toneMapped: false })
        : new T.MeshStandardMaterial({ color }),
    )
    parent.add(m)
    m.position.set(x, y, z)
    return m
  }
  const stump = new T.Group(),
    axe = new T.Group()
  scene.add(stump)
  stump.position.set(doorX + 2.94, 0, doorZ + 1.85)
  mesh(stump, new T.CylinderGeometry(0.34, 0.4, 0.65, 14), 0x57321c, 0, 0.33, 0)
  mesh(stump, new T.CylinderGeometry(0.33, 0.33, 0.025, 14), 0xdeac6e, 0, 0.66, 0)
  stump.add(axe)
  axe.position.y = 0.79
  axe.rotation.z = -0.42
  mesh(axe, new T.BoxGeometry(0.115, 0.32, 0.31), 0x59606b, 0, 0, 0)
  mesh(axe, new T.BoxGeometry(0.12, 0.068, 0.35), 0xbfcbd0, 0, -0.125, 0)
  mesh(axe, new T.CylinderGeometry(0.046, 0.039, 0.93, 10), 0xb56226, 0, 0.44, 0)
  mesh(axe, new T.CylinderGeometry(0.052, 0.05, 0.22, 10), 0xa9210b, 0, 0.83, 0)
  const swing = axe.clone()
  scene.add(swing)
  let chop = 0
  function plume(smoke: boolean) {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')!
    const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    const stops = smoke
      ? ['#32292977', '#40383755', '#574c4400']
      : ['#fff9b8ff', '#ff9b0baa', '#ff370000']
    stops.forEach((c, i) => fade.addColorStop(i * 0.5, c))
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 128, 128)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  const fireMap = plume(false),
    smokeMap = plume(true)
  function flames(parent: T.Object3D, y: number) {
    const group = new T.Group()
    group.position.y = y
    group.userData.effect = true
    parent.add(group)
    group.visible = false
    const light = new T.PointLight(0xff7c21, 4, 4)
    group.add(light)
    light.position.y = 0.74
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4
      const flame = mesh(
        group,
        new T.ConeGeometry(0.17, 0.95, 7),
        [0xff5210, 0xffac18, 0xffe267][i % 3],
        0.24 * Math.sin(a),
        0.44,
        0.24 * Math.cos(a),
        true,
      )
      flame.scale.set(0.74, 0.58, 0.74)
      flame.position.y = 0.23
      flame.material.transparent = true
      flame.material.opacity = 0.55
      flame.material.depthWrite = false
      flame.rotation.z = Math.sin(a) * 0.29
    }
    for (let i = 0; i < 24; i++) {
      const smoke = i >= 17
      const mote = new T.Sprite(
        new T.SpriteMaterial({
          map: smoke ? smokeMap : fireMap,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      )
      mote.userData.smoke = smoke
      group.add(mote)
    }
    return group
  }
  const camp = new T.Group()
  scene.add(camp)
  const blaze = flames(camp, 0.23),
    engine = flames(bike, 0.55)
  for (let i = 0; i < 6; i++)
    mesh(
      camp,
      new T.CylinderGeometry(0.09, 0.09, 1, 9),
      0x613720,
      0.22 * Math.sin(i),
      0.18,
      0.22 * Math.cos(i),
    ).rotation.set(1.48, i, 0, 'YXZ')
  for (let i = 0; i < 12; i++)
    mesh(
      camp,
      new T.DodecahedronGeometry(0.15),
      0x66636a,
      0.68 * Math.sin((i * Math.PI) / 6),
      0.105,
      0.68 * Math.cos((i * Math.PI) / 6),
    )
  let wood = 0,
    damage = 0,
    time = 0,
    message = '',
    until = 0
  const chopped = new Set<ForestTree>()
  const scars = Array.from({ length: 36 }, () =>
    mesh(scene, new T.SphereGeometry(0.052, 7, 5), 0x292321, 0, 0, 0),
  )
  let index = 0
  function mark(point: T.Vector3, parent: T.Object3D = scene) {
    const scar = scars[index++ % scars.length]
    parent.add(scar)
    scar.position.copy(parent.worldToLocal(point.clone()))
    scar.visible = true
  }
  function reset() {
    swing.visible = false
    chop = 0
    axe.visible = true
    camp.visible = blaze.visible = engine.visible = false
    chopped.clear()
    wood = damage = time = until = index = 0
    scars.forEach((m) => (m.visible = false))
  }
  reset()
  function notice(s: string) {
    message = s
    until = time + 2.2
  }
  function nearby(p: T.Vector3) {
    if (axe.visible)
      return Math.hypot(p.x - stump.position.x, p.z - stump.position.z) < 1.9
        ? 'E · Взять топор'
        : ''
    return treeAt(p) ? 'E · Нарубить дров' : ''
  }
  function treeAt(p: T.Vector3) {
    return trees.find((t) => !chopped.has(t) && Math.hypot(p.x - t.x, p.z - t.z) < 1.85)
  }
  function interact(p: T.Vector3) {
    if (!nearby(p)) return false
    if (axe.visible) {
      axe.visible = false
      notice('Топор в рюкзаке · Подойди к дереву')
    } else {
      const tree = treeAt(p)!
      chop = 0.51
      swing.visible = true
      swing.position.set(tree.x, 1.1, tree.z)
      swing.rotation.order = 'YXZ'
      swing.rotation.y = Math.atan2(p.x - tree.x, p.z - tree.z)
      chopped.add(tree)
      wood++
      notice('Дрова +1 · В рюкзаке ' + wood)
    }
    return true
  }
  function build(p: T.Vector3, yaw: number) {
    if (wood < 3) return false
    const x = p.x - 1.85 * Math.sin(yaw),
      z = p.z - 1.85 * Math.cos(yaw)
    if (
      !free(x, z, 1) ||
      Math.hypot(x - bike.position.x, z - bike.position.z) < 2 ||
      Math.hypot(x - stump.position.x, z - stump.position.z) < 1.3
    ) {
      notice('Найди свободное место перед собой')
      return false
    }
    wood -= 3
    camp.position.set(x, 0.12, z)
    camp.visible = blaze.visible = true
    notice('Костёр горит · Потрачено 3 полена')
    return true
  }
  function update(dt: number) {
    time += dt
    if (chop > 0) {
      chop = Math.max(0, chop - dt)
      swing.rotation.x = 1.38 + Math.sin(chop * 8) * 0.7
      swing.position.y = 0.95 + chop
      swing.visible = chop > 0
    }
    for (const fire of [engine, blaze]) {
      if (!fire.visible) continue
      fire.children.forEach((m, i) => {
        if (m instanceof T.PointLight) m.intensity = 4 + Math.sin(time * 16)
        else if (m instanceof T.Sprite) {
          const smoke = m.userData.smoke
          const t = (time * (smoke ? 0.48 : 1.28) + i * 0.38197) % 1
          const radius = 0.24 * (1 - t)
          m.position.set(
            Math.sin(i * 2.4) * radius + t * t * 0.22,
            smoke ? 0.7 + t * 1.65 : 0.15 + t * 0.76,
            Math.cos(i * 2.4) * radius,
          )
          const size = smoke ? 0.55 + t * 0.87 : 0.55 * (1 - t * 0.76)
          m.scale.set(size, size * (smoke ? 1.1 : 1.8), 1)
          m.material.rotation = 0.18 * Math.sin(i + time * 3)
          m.material.opacity = (1 - t) * (smoke && fire === blaze ? 0.4 : 1)
        } else m.scale.y = 0.5 + 0.24 * Math.sin(time * 11 + i * 3)
      })
    }
  }
  return {
    nearby,
    interact,
    build,
    reset,
    update,
    mark,
    hitBike(point: T.Vector3) {
      mark(point, bike)
      damage++
      engine.visible = damage >= 2
      notice(damage >= 2 ? 'Мотособака загорелась!' : 'Мотор повреждён · Ехать нельзя')
    },
    get broken() {
      return damage > 0
    },
    get campfire() {
      return camp.visible
    },
    get burning() {
      return engine.visible
    },
    get wood() {
      return wood
    },
    get axe() {
      return !axe.visible
    },
    get message() {
      return time < until ? message : ''
    },
  }
}
