import * as T from 'three'
import { model, winterPerson } from '../../entities/WinterPerson'

export function createBus() {
  const root = new T.Group()
  root.name = 'ПАЗ · Лойма'
  const shell = model(root),
    windows = model(root)
  const cream = 0xf5dfad,
    red = 0xac3724,
    glass = 0x203441,
    black = 0x222326
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    ;(color === glass ? windows : shell).add(color, x, y, z, w / 2, h / 2, d / 2, 0, true)
  }
  box(black, 0, 0.49, 0, 2.38, 0.22, 6.8)
  box(cream, 0, 2.73, 0, 2.46, 0.24, 6.86)
  box(0xe4eff7, 0, 2.89, 0, 2.39, 0.1, 6.78)
  for (const s of [-1, 1]) {
    box(cream, 0, 1.12, 3.37 * s, 2.43, 1.23, 0.14)
    box(glass, 0, 2.13, 3.37 * s, 2.34, 0.86, 0.12)
    box(cream, 0, 2.13, 3.44 * s, 0.055, 0.9, 0.03)
    box(red, 0, 1.46, 3.45 * s, 2.43, 0.2, 0.04)
    box(black, 0, 0.53, 3.46 * s, 2.49, 0.18, 0.16)
    box(cream, 1.17 * s, 1.61, 3.29, 0.1, 2.1, 0.2)
    box(black, 1.34 * s, 2.17, 3.24, 0.15, 0.34, 0.1)
    box(black, 1.25 * s, 2.32, 3.24, 0.26, 0.04, 0.04)
    for (let j = 0; j < 5; j++) {
      const z = -2.77 + j * 1.12
      box(cream, s * 1.16, 1.09, z, 0.13, 1.04, 1.13)
      box(red, s * 1.23, 1.45, z, 0.025, 0.21, 1.13)
      box(glass, 1.16 * s, 2.1, z, 0.12, 1, 1.09)
      box(cream, 1.17 * s, 2.1, z - 0.53, 0.15, 1, 0.065)
      box(black, 1.23 * s, 2.35, z, 0.02, 0.031, 1.1)
    }
  }
  box(cream, 1.16, 1.1, 2.78, 0.14, 1.06, 1.08)
  box(glass, 1.16, 2.12, 2.78, 0.12, 1, 1.08)
  box(red, 1.23, 1.45, 2.78, 0.025, 0.21, 1.08)
  box(black, 0, 1, 3.46, 1.24, 0.49, 0.05)
  for (let i = 0; i < 5; i++) box(cream, 0, 0.82 + i * 0.09, 3.5, 1.19, 0.024, 0.03)
  box(cream, -1.09, 0.36, 2.75, 0.4, 0.1, 1.04)
  shell.finish()
  windows.finish()
  const tail = new T.MeshBasicMaterial({ color: red })
  const lights = new T.MeshBasicMaterial({ color: 0xffe6aa })
  const wheels: T.Group[] = []
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const light = new T.Mesh(
        new T.CylinderGeometry(0.13, 0.13, 0.06, 14).rotateX(Math.PI / 2),
        side > 0 ? lights : tail,
      )
      light.position.set(s * 0.92, 0.97, side * 3.46)
      root.add(light)
      const wheel = new T.Group()
      wheel.position.set(1.11 * s, 0.45, side * 1.89)
      for (const [r, w, c] of [
        [0.45, 0.31, black],
        [0.246, 0.33, 0x99978c],
        [0.105, 0.36, black],
      ])
        wheel.add(
          new T.Mesh(
            new T.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2),
            new T.MeshStandardMaterial({ color: c }),
          ),
        )
      wheels.push(wheel)
      root.add(wheel)
    }
  }
  const door = model(root, -1.18, 0, 2.75)
  door.node.name = 'Дверь ПАЗ'
  door.add(cream, 0, 1.58, 0, 0.068, 1.02, 0.54, 0, true)
  for (const s of [-1, 1]) door.add(glass, -0.072, 1.89, s * 0.26, 0.012, 0.59, 0.22, 0, true)
  door.finish()
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 72
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffedbb'
    ctx.fillRect(0, 0, 384, 72)
    ctx.fillStyle = '#252421'
    ctx.font = 'bold 59px sans-serif'
    ctx.fillText('1   ЛОЙМА', 22, 58)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const sign = new T.Mesh(new T.PlaneGeometry(1.64, 0.31), new T.MeshBasicMaterial({ map }))
    sign.position.set(0, 2.64, 3.48)
    root.add(sign)
  }
  const interior = model(root)
  const seat = 0x34615d,
    trim = 0x252f35,
    rail = 0xd69939
  for (const x of [-0.7, 0.7]) {
    for (const z of [-2.7, -1.7, -0.7, 0.3, 1.3, 2.4]) {
      if (z > 2 && x < 0) continue
      interior.add(seat, x, 1.02, z, 0.34, 0.075, 0.29, 0, true)
      interior.add(seat, x, 1.31, z - 0.28, 0.34, 0.34, 0.07, 0, true)
      interior.add(trim, x, 0.8, z, 0.055, 0.22, 0.055, 0, true)
      interior.add(rail, x, 1.68, z - 0.28, 0.25, 0.026, 0.026, 0, true)
    }
    interior.add(rail, x, 2.48, 0, 0.026, 0.026, 3.2, 0, true)
    interior.add(rail, x, 1.54, 1.68, 0.026, 0.96, 0.026, 0, true)
  }
  interior.add(trim, 0.62, 1.43, 3.05, 0.48, 0.12, 0.26, 0, true)
  for (let i = 0; i < 4; i++)
    interior.add(0xffedbe, 0, 2.58, -2.4 + i * 1.6, 0.15, 0.025, 0.42, 0, true)
  interior.finish()
  const driver = winterPerson(
    interior.node,
    'Водитель ПАЗа',
    1,
    0x33455a,
    0x252f35,
    0.68,
    0.28,
    2.41,
  )
  for (const leg of driver.legs) leg.rotation.x = -1.24
  driver.left.rotation.x = driver.arm.rotation.x = -1.29
  const steering = new T.Mesh(
    new T.TorusGeometry(0.23, 0.023, 6, 24),
    new T.MeshStandardMaterial({ color: trim }),
  )
  steering.position.set(0.68, 1.59, 2.85)
  steering.rotation.x = -0.58
  interior.node.add(steering)
  function cabin(inside: boolean) {
    windows.node.visible = !inside
    interior.node.visible = inside
  }
  cabin(false)
  return { root, tail, wheels, door: door.node, cabin }
}

export function boarding(group: T.Group, door: T.Group) {
  const platform = new T.Group()
  group.add(platform)
  const arriving = winterPerson(platform, 'Приехал в Лойму', 1, 0x446952, 0xec9035)
  const waiting = winterPerson(platform, 'На автобус', 2, 0x9c3546, 0xffddb5)
  function walk(person: typeof arriving, t: number, side: number) {
    const { body, legs, arm, left } = person
    const distance = t * 6
    body.position.set(
      -0.58 - distance,
      0.61 * (1 - T.MathUtils.smoothstep(distance, 0.2, 1.1)),
      2.75 + side * Math.max(0, distance - 1) * 0.52,
    )
    body.rotation.y = ((side === 1 ? 1 : -1) * Math.PI) / 2 + (distance > 1 ? 0.48 : 0)
    const swing = t > 0 && t < 1 ? Math.sin(distance * 5) : 0
    legs[0].rotation.x = 0.39 * swing
    legs[1].rotation.x = -0.39 * swing
    arm.rotation.x = 0.29 * swing
    left.rotation.x = -0.29 * swing
  }
  function slide(time: number) {
    door.position.z =
      2.75 - 1.11 * (T.MathUtils.smoothstep(time, 0, 0.8) - T.MathUtils.smoothstep(time, 8.5, 9.3))
    door.position.x = door.position.z < 2.75 ? -1.31 : -1.18
  }
  function animate(time: number) {
    slide(time)
    arriving.body.visible = time >= 0.8 && time < 5.8
    waiting.body.visible = time < 8.5
    walk(arriving, T.MathUtils.clamp((time - 0.8) / 5, 0, 1), -1)
    walk(waiting, 1 - T.MathUtils.clamp((time - 3.5) / 5, 0, 1), 1)
  }
  animate(0)
  return { platform, animate, slide }
}

export function stopSign(parent: T.Group) {
  const sign = model(parent, -3.45, 0, 4.6)
  sign.node.name = 'Остановка по требованию'
  sign.add(0x767d82, 0, 1.14, 0, 0.038, 1.14, 0.038, 0, true)
  sign.add(0x2157ae, 0, 2.4, 0, 0.34, 0.43, 0.045, 0, true)
  for (const side of [-1, 1]) {
    sign.add(0xffffff, 0, 2.45, 0.05 * side, 0.29, 0.31, 0.01, 0, true)
    sign.add(0x19262f, 0, 2.44, 0.07 * side, 0.22, 0.11, 0.01, 0, true)
    for (const x of [-0.14, 0, 0.14])
      sign.add(0xffffff, x, 2.47, 0.085 * side, 0.05, 0.043, 0.01, 0, true)
    for (const x of [-0.14, 0.14]) sign.add(0x19262f, x, 2.33, 0.07 * side, 0.048, 0.048, 0.015)
  }
  sign.finish()
}
