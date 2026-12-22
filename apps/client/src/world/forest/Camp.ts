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
  axe.rotation.set(1.05, 0, -0.52, 'YXZ')
  // Forged poll and flared cheek, with a separate honed edge.
  function cheek(points: number[][], width: number, color: number) {
    const outline = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)))
    const geo = new T.ExtrudeGeometry(outline, {
      depth: width,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
    geo.translate(0, 0, -width / 2).rotateY(-Math.PI / 2)
    mesh(axe, geo, color, 0, 0, 0)
  }
  cheek(
    [
      [-0.106, -0.063],
      [0.08, -0.064],
      [0.218, -0.087],
      [0.233, 0.031],
      [0.199, 0.178],
      [0.095, 0.087],
      [0.036, 0.058],
      [-0.106, 0.057],
    ],
    0.085,
    0x59606b,
  )
  cheek(
    [
      [0.208, -0.086],
      [0.25, -0.092],
      [0.261, 0.029],
      [0.224, 0.202],
      [0.195, 0.172],
      [0.228, 0.03],
    ],
    0.049,
    0xd4dee2,
  )
  mesh(axe, new T.CylinderGeometry(0.046, 0.039, 0.93, 10), 0xb56226, 0, 0.44, 0)
  mesh(axe, new T.CylinderGeometry(0.052, 0.05, 0.22, 10), 0xa9210b, 0, 0.83, 0)
  const hand = new T.Group()
  hand.name = 'Held axe'
  scene.add(hand)
  const tool = axe.clone()
  hand.add(tool)
  tool.scale.setScalar(0.68)
  tool.rotation.set(Math.PI, 0.87, 0.015, 'YXZ')
  tool.position.set(0, 0.35, 0)
  mesh(
    hand,
    new T.CylinderGeometry(0.065, 0.092, 0.4, 14),
    0x29496a,
    0.034,
    -0.09,
    0.16,
  ).rotation.x = -1.05
  mesh(hand, new T.SphereGeometry(0.082, 14, 10), 0x454933, 0, 0, 0)
  for (let i = 0; i < 4; i++)
    mesh(
      hand,
      new T.CapsuleGeometry(0.019, 0.065, 4, 8),
      0x5d603e,
      -0.026,
      0.052 - i * 0.034,
      0.04,
    ).rotation.z = 1.48
  mesh(hand, new T.CapsuleGeometry(0.025, 0.082, 4, 8), 0x484b35, 0.034, 0.027, 0.063).rotation.z =
    -0.73
  function pose(camera: T.PerspectiveCamera, held: boolean) {
    hand.visible = held
    if (!held) {
      chop = 0
      return
    }
    const swing = Math.sin((chop * Math.PI) / 0.51)
    const x = Math.min(0.29, 0.213 * camera.aspect)
    hand.position.set(x * (1 - swing * 0.7), -0.24 - swing * 0.06, -0.53 - swing * 0.14)
    hand.position.applyQuaternion(camera.quaternion).add(camera.position)
    hand.quaternion.copy(camera.quaternion)
    hand.rotateX(-0.36 - swing * 1.31)
    hand.rotateZ(-0.07 + swing * 0.44)
  }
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
  const fires: T.Group[] = []
  let count = 0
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
    hand.visible = false
    chop = 0
    axe.visible = true
    for (const fire of fires) fire.visible = false
    count = 0
    engine.visible = false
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
      notice('Топор в руках · Подойди к дереву')
    } else {
      const tree = treeAt(p)!
      chop = 0.51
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
      fires.some((f) => f.visible && Math.hypot(f.position.x - x, f.position.z - z) < 1.65) ||
      !free(x, z, 1) ||
      Math.hypot(x - bike.position.x, z - bike.position.z) < 2 ||
      Math.hypot(x - stump.position.x, z - stump.position.z) < 1.3
    ) {
      notice('Найди свободное место перед собой')
      return false
    }
    wood -= 3
    place(x, z)
    notice('Костёр горит · Потрачено 3 полена')
    return true
  }
  function place(x: number, z: number) {
    if (!fires[count]) {
      blaze.visible = true
      const fire = camp.clone()
      scene.add(fire)
      fires.push(fire)
    }
    const fire = fires[count++]
    fire.position.set(x, 0.12, z)
    fire.visible = true
  }
  function update(dt: number) {
    time += dt
    chop = Math.max(0, chop - dt)
    animate(engine)
    for (let i = 0; i < count; i++) {
      const group = fires[i].children[0]
      group.children[0].visible = i >= count - 3
      animate(group)
    }
  }
  function animate(fire: T.Object3D) {
    if (!fire.visible) return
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
        m.material.opacity = (1 - t) * (smoke && fire !== engine ? 0.4 : 1)
      } else m.scale.y = 0.5 + 0.24 * Math.sin(time * 11 + i * 3)
    })
  }
  return {
    pose,
    get count() {
      return count
    },
    nearby,
    interact,
    build,
    get newest() {
      const { x, z } = fires[count - 1].position
      return { x, z }
    },
    sync(points: { x: number; z: number }[]) {
      if (
        count === points.length &&
        points.every((p, i) => fires[i].position.x === p.x && fires[i].position.z === p.z)
      )
        return
      for (const f of fires) f.visible = false
      count = 0
      for (const p of points) place(p.x, p.z)
    },
    reset,
    update,
    mark,
    hitBike(point: T.Vector3) {
      mark(point, bike)
      damage++
      engine.visible = damage >= 2
      notice(damage >= 2 ? 'Мотособака загорелась!' : 'Мотор повреждён · Ехать нельзя')
    },
    swing() {
      chop = 0.51
    },
    get broken() {
      return damage > 0
    },
    warm(p: T.Vector3) {
      return fires.some(
        (f) => f.visible && Math.hypot(f.position.x - p.x, f.position.z - p.z) < 3.3,
      )
    },
    get campfire() {
      return count > 0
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
