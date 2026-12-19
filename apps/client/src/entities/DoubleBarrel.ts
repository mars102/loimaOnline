import type { ShotgunCue } from '../systems/ShotgunAudio'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

function walnut() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#894927'
  ctx.fillRect(0, 0, 512, 128)
  for (let y = -10; y < 140; y++) {
    ctx.strokeStyle = y % 3 === 0 ? '#32140d66' : '#f2a56544'
    ctx.beginPath()
    for (let x = 0; x <= 512; x += 8)
      ctx.lineTo(x, y + 5 * Math.sin(0.024 * x + y * 0.06) + 3 * Math.cos(0.044 * x + 0.17 * y))
    ctx.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, roughness: 0.43 })
}

// Start movement sounds before contact so their peaks land on the animation.
const reloadCues: readonly [number, ShotgunCue, number, boolean?][] = [
  [0.143, 'unlock', 0.08],
  [0.566, 'eject', 0],
  [1.204, 'seatLeft', -0.12],
  [1.424, 'seatRight', 0.12, true],
  [1.806, 'lock', 0.06],
]
export function doubleBarrel(scene: T.Scene, click: (cue: ShotgunCue, pan: number) => void) {
  const rig = new T.Group(),
    body = new T.Group(),
    hinge = new T.Group()
  scene.add(rig)
  rig.add(body)
  body.add(hinge)
  const steel = new T.MeshStandardMaterial({ color: 0x444852, metalness: 0.32, roughness: 0.36 })
  const silver = new T.MeshStandardMaterial({ color: 0x626368, metalness: 0.24, roughness: 0.4 })
  const brass = new T.MeshStandardMaterial({ color: 0xbd8b44, metalness: 0.35, roughness: 0.26 })
  const dark = new T.MeshStandardMaterial({ color: 0x11151c })
  const leather = new T.MeshStandardMaterial({ color: 0x382820 })
  const red = new T.MeshStandardMaterial({ color: 0xcb2419 })
  const wood = walnut()
  function mesh(
    parent: T.Object3D,
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const item = new T.Mesh(geometry, material)
    item.position.set(x, y, z)
    parent.add(item)
    return item
  }
  function box(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.004,
  ) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z)
  }
  function tube(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    length: number,
  ) {
    const m = mesh(parent, new T.CylinderGeometry(r, r, length, 24), mat, x, y, z)
    m.rotation.x = Math.PI / 2
    return m
  }
  // The origin is the hinge under the two chambers. Forward is local -Z.
  box(body, wood, 0, -0.045, 0.256, 0.07, 0.111, 0.285, 0.027).rotation.x = 0.24
  box(body, steel, 0, 0.002, 0.081, 0.097, 0.083, 0.162, 0.016)
  box(body, silver, 0, 0.017, 0.066, 0.099, 0.054, 0.12, 0.012)
  box(body, brass, 0, 0.018, 0.137, 0.092, 0.063, 0.006)
  box(body, steel, 0, 0.045, 0.089, 0.028, 0.012, 0.09).rotation.y = -0.12
  box(body, brass, 0, 0.052, 0.095, 0.006, 0.003, 0.055)
  box(body, dark, 0, 0.008, 0.158, 0.075, 0.062, 0.015)
  for (const s of [-1, 1]) {
    const x = s * 0.023
    tube(hinge, steel, x, 0.028, -0.352, 0.022, 0.7)
    tube(hinge, silver, x, 0.028, -0.054, 0.024, 0.115)
    tube(hinge, dark, x, 0.028, 0.003, 0.019, 0.004)
    tube(hinge, brass, x, 0.028, -0.114, 0.023, 0.005)
    tube(hinge, silver, x, 0.028, -0.689, 0.0224, 0.004)
    for (const z of [0.035, 0.099])
      tube(body, brass, s * 0.05, 0.018, z, 0.006, 0.004).rotation.set(0, Math.PI / 2, 0)
  }
  box(hinge, steel, 0, 0.046, -0.36, 0.015, 0.013, 0.68)
  box(hinge, wood, 0, -0.003, -0.263, 0.084, 0.055, 0.309, 0.023)
  for (let i = 0; i < 9; i++)
    box(hinge, leather, 0, -0.009, -0.205 - i * 0.012, 0.086, 0.041, 0.004)
  mesh(
    hinge,
    new T.SphereGeometry(0.006),
    new T.MeshBasicMaterial({ color: 0xff5819 }),
    0,
    0.057,
    -0.684,
  )
  const flash = mesh(
    hinge,
    new T.OctahedronGeometry(0.065),
    new T.MeshBasicMaterial({ color: 0xffda73 }),
    0,
    0.028,
    -0.75,
  )
  flash.scale.z = 1.75
  flash.visible = false
  const graphite = new T.MeshStandardMaterial({ color: 0x242931, roughness: 0.47 })
  box(hinge, graphite, 0, 0.048, -0.105, 0.056, 0.014, 0.194)
  const sightHeight = 0.124
  const optic = new T.Group()
  hinge.add(optic)
  optic.position.set(0, sightHeight, -0.06)
  box(optic, dark, 0, -0.065, 0, 0.074, 0.021, 0.082)
  box(optic, graphite, 0, -0.055, 0, 0.055, 0.014, 0.046)
  const housing = new T.CylinderGeometry(0.056, 0.056, 0.016, 64, 1, true)
  const finish = graphite.clone()
  finish.side = T.DoubleSide
  mesh(optic, housing, finish, 0, 0, 0).rotation.x = Math.PI / 2
  for (const side of [-1, 1]) {
    mesh(optic, new T.TorusGeometry(0.056, 0.004, 10, 64), graphite, 0, 0, side * 0.008)
    tube(optic, silver, side * 0.026, -0.065, 0.041, 0.004, 0.003)
    for (let i = 0; i < 6; i++)
      box(
        body,
        dark,
        side * 0.038,
        0.042,
        0.041 + i * 0.012,
        0.016,
        0.005,
        0.004,
        0.001,
      ).rotation.y = side * 0.39
    tube(hinge, graphite, side * 0.023, 0.028, -0.666, 0.023, 0.042)
    tube(hinge, dark, side * 0.023, 0.028, -0.703, 0.017, 0.002)
    tube(body, steel, side * 0.035, 0.032, 0.087, 0.015, 0.104)
  }
  for (let i = 0; i < 12; i++)
    box(hinge, steel, 0, 0.054, -0.218 - i * 0.025, 0.018, 0.006, 0.009, 0.001)
  box(hinge, dark, 0, 0.062, -0.676, 0.012, 0.022, 0.023)
  mesh(
    hinge,
    new T.SphereGeometry(0.004, 12, 8),
    new T.MeshBasicMaterial({ color: 0xff6027 }),
    0,
    0.077,
    -0.667,
  )
  mesh(optic, new T.TorusGeometry(0.052, 0.001, 6, 64), silver, 0, 0, 0.008)
  const lens = new T.MeshBasicMaterial({
    color: 0x70c7dd,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  })
  mesh(optic, new T.CircleGeometry(0.054, 64), lens, 0, 0, 0)
  // The world model shares geometry with the view model but has no arms or effects.
  const world = body.clone()
  scene.add(world)
  const dot = mesh(
    optic,
    new T.CircleGeometry(0.0016, 16),
    new T.MeshBasicMaterial({ color: 0xff2410, toneMapped: false }),
    0,
    0,
    0.009,
  )
  const skin = new T.MeshStandardMaterial({ color: 0xe2af8c, roughness: 0.75 })
  world.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ')
  function cloth(camo: boolean) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = camo ? '#365780' : '#535639'
    ctx.fillRect(0, 0, 256, 256)
    if (camo) {
      const palette = ['#304e76', '#42648c', '#56769a', '#254365']
      for (let i = 0; i < 66; i++) {
        ctx.fillStyle = palette[i % 4]
        const x = Math.random() * 256,
          y = Math.random() * 256
        for (let j = 0; j < 14; j++)
          ctx.fillRect(x + Math.sin(j * 0.55) * 9, y + j * 2, 8 + Math.random() * 18, 6)
      }
    }
    for (let i = 0; i < 256; i += 3) {
      ctx.fillStyle = '#08060432'
      ctx.fillRect(0, i, 256, 1)
      ctx.fillStyle = '#fff9d824'
      ctx.fillRect(i, 0, 1, 256)
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshStandardMaterial({ map, roughness: 0.88 })
  }
  const shellMaterial = cloth(false)
  const sleeveMat = cloth(true)
  const hands = new T.Group()
  body.add(hands)
  const support = new T.Group()
  hands.add(support)
  const limb = (
    parent: T.Object3D,
    mat: T.Material,
    from: number[],
    to: number[],
    a: number,
    b: number,
  ) => {
    const start = new T.Vector3().fromArray(from),
      end = new T.Vector3().fromArray(to)
    const m = mesh(parent, new T.CylinderGeometry(b, a, start.distanceTo(end), 20), mat, 0, 0, 0)
    m.position.lerpVectors(start, end, 0.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
    return m
  }
  const cuff = [-0.099, -0.064, -0.222]
  limb(support, sleeveMat, [-0.228, -0.168, 0.13], cuff, 0.092, 0.069)
  limb(support, shellMaterial, [-0.13, -0.086, -0.164], cuff, 0.066, 0.059)
  for (let i = 0; i < 4; i++) {
    const t = i * 0.015
    limb(
      support,
      sleeveMat,
      [-0.153 - t, -0.102 - t * 0.64, -0.127 + t * 1.8],
      [-0.16 - t, -0.106 - t * 0.64, -0.114 + t * 1.8],
      0.078,
      0.077,
    )
  }
  box(support, shellMaterial, -0.051, -0.039, -0.262, 0.113, 0.083, 0.132, 0.032).rotation.z = 0.42
  for (let i = 0; i < 4; i++) {
    box(
      support,
      shellMaterial,
      0.028,
      -0.031,
      -0.316 + i * 0.028,
      0.063,
      0.055,
      0.027,
      0.012,
    ).rotation.z = 0.66
  }
  box(support, shellMaterial, -0.055, 0.006, -0.29, 0.039, 0.043, 0.106, 0.017).rotation.x = 0.21
  box(support, skin, -0.054, 0.015, -0.342, 0.032, 0.034, 0.044, 0.015)
  limb(support, silver, [-0.137, -0.091, -0.152], [-0.131, -0.087, -0.163], 0.071, 0.069)
  box(hands, shellMaterial, 0.045, -0.061, 0.165, 0.08, 0.105, 0.119, 0.036).rotation.z = -0.43
  limb(hands, sleeveMat, [0.072, -0.07, 0.19], [0.179, -0.167, 0.354], 0.062, 0.085)
  for (let i = 0; i < 4; i++) {
    box(
      hands,
      shellMaterial,
      0.005,
      -0.033 - i * 0.017,
      0.144 + i * 0.005,
      0.027,
      0.02,
      0.067,
      0.009,
    ).rotation.z = -0.42
    box(hands, skin, -0.001, -0.034 - i * 0.017, 0.113 + i * 0.005, 0.023, 0.019, 0.022, 0.008)
  }
  const cartridges = [-1, 1].map((side) => {
    const shell = new T.Group()
    hinge.add(shell)
    tube(shell, red, 0, 0, -0.041, 0.017, 0.067)
    tube(shell, brass, 0, 0, -0.004, 0.018, 0.017)
    tube(shell, brass, 0, 0, 0.005, 0.019, 0.003)
    tube(shell, silver, 0, 0, 0.007, 0.006, 0.002)
    return { shell, side }
  })
  const glove = new T.Group()
  hinge.add(glove)
  box(glove, shellMaterial, -0.062, 0.023, 0.036, 0.068, 0.098, 0.077, 0.029)
  box(glove, sleeveMat, -0.144, 0.008, 0.05, 0.135, 0.094, 0.1, 0.027)
  for (let i = 0; i < 3; i++)
    box(glove, skin, -0.012, 0.059, 0.006 + i * 0.022, 0.088, 0.024, 0.022, 0.01)
  box(glove, shellMaterial, -0.012, -0.001, 0.032, 0.092, 0.03, 0.032, 0.014)
  let sight = 0,
    aim = false
  let ammo = 2,
    elapsed = 0,
    reloading = false,
    recoil = 0
  const ease = T.MathUtils.smoothstep
  function reset() {
    sight = 0
    aim = false
    ammo = 2
    elapsed = recoil = 0
    reloading = false
    rig.visible = false
  }
  reset()
  function shoot() {
    ammo--
    flash.position.x = ammo === 1 ? -0.023 : 0.023
    recoil = 1
  }
  function reload() {
    if (reloading || ammo === 2) return
    reloading = true
    elapsed = 0
    aim = false
  }
  function update(camera: T.PerspectiveCamera, dt: number) {
    rig.visible = true
    rig.position.copy(camera.position)
    rig.quaternion.copy(camera.quaternion)
    recoil = Math.max(0, recoil - dt / 0.36)
    const kick = recoil ** 3
    flash.visible = recoil > 0.78
    if (reloading) {
      const before = elapsed
      elapsed += dt
      for (const [at, cue, pan, second] of reloadCues) {
        if (second && ammo === 1) continue
        if (before < at && elapsed >= at) click(cue, pan)
      }
      if (elapsed >= 2.16) {
        ammo = 2
        reloading = false
        elapsed = 0
      }
    }
    const t = elapsed
    const lift = ease(t, 0.17, 0.63) - ease(t, 1.81, 2.16)
    const open = ease(t, 0.32, 0.69) - ease(t, 1.62, 1.89)
    support.visible = lift < 0.54
    support.position.set(-lift * 0.25, -lift * 0.29, 0)
    body.position.set(
      0.125 - 0.163 * lift,
      -0.213 + 0.145 * lift + kick * 0.016,
      -0.5 + 0.01 * lift + kick * 0.04,
    )
    body.rotation.set(
      0.084 + 0.54 * lift + 0.115 * kick,
      0.125 + 0.413 * lift,
      -0.045 + 0.25 * lift,
      'YXZ',
    )
    sight = T.MathUtils.damp(sight, aim && !reloading ? 1 : 0, 16, dt)
    body.position.x *= 1 - sight
    body.position.y = T.MathUtils.lerp(body.position.y, -sightHeight + kick * 0.017, sight)
    body.position.z += 0.15 * sight
    dot.visible = sight > 0.96
    body.rotation.y *= 1 - sight
    body.rotation.x = T.MathUtils.lerp(body.rotation.x, 0.106 * kick, sight)
    body.rotation.z *= 1 - sight
    hinge.rotation.x = -1.05 * open
    for (const { shell, side } of cartridges) {
      shell.rotation.set(0, 0, 0)
      shell.position.set(side * 0.023, 0.028, 0)
      if (ammo === 1 && side > 0) continue
      if (t >= 0.61 && t < 1) {
        const flight = t - 0.61
        shell.position.x += side * flight * 0.41
        shell.position.z += flight * 1.35
        shell.position.y += flight * 0.5 - flight * flight * 3
        shell.rotation.x = -flight * 10
        shell.rotation.y = side * flight * 5
      } else if (t >= 1) {
        const insertion = 1 - ease(t, 1.03, side < 0 ? 1.39 : 1.51)
        shell.position.x -= 0.19 * insertion
        shell.position.z += 0.157 * insertion
        shell.rotation.y = -0.52 * insertion
      }
    }
    glove.visible = t >= 1 && t < 1.68
    const reach = 1 - ease(t, 1.03, 1.48)
    const back = ease(t, 1.47, 1.68)
    glove.position.set(-0.19 * reach - 0.32 * back, 0, 0.157 * reach + 0.04 * back)
  }
  return {
    reset,
    shoot,
    reload,
    update,
    get ammo() {
      return ammo
    },
    get reloading() {
      return reloading
    },
    world,
    aim(value: boolean) {
      aim = value
    },
    hide() {
      reloading = false
      elapsed = 0
      aim = false
      sight = 0
      rig.visible = false
    },
    get visible() {
      return rig.visible
    },
  }
}
