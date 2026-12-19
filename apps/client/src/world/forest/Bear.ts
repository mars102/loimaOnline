import { doorZ } from '../cabin/cabin'
import { trail } from '@loima/shared'
import * as T from 'three'
import type { Ground } from './Impacts'

export function createBear(
  scene: T.Scene,
  ground: Ground,
  blood: (p: T.Vector3, d: T.Vector3, large: boolean) => void,
) {
  const crossingZ = doorZ + 17,
    centerX = trail(crossingZ)
  const { body, head, legs, marks, scale, bellyHeight } = bearModel(scene, false)
  let crossing = false,
    elapsed = -1
  const start = new T.Vector3(),
    end = new T.Vector3()
  let turn = 0
  let dragTime = -1,
    fromX = 0,
    toX = 0
  function blocking() {
    return elapsed >= 0 && dragTime < 1
  }
  function nearby(p: T.Vector3) {
    return (
      blocking() && elapsed >= 2.1 && Math.hypot(p.x - body.position.x, p.z - body.position.z) < 2.1
    )
  }
  function drag(camera: T.PerspectiveCamera, dt: number, yaw: number, pitch: number) {
    const p = camera.position,
      cub = body.position
    if (dragTime < 0) {
      fromX = cub.x
      const center = trail(cub.z)
      toX = center + (p.x < center ? -2.25 : 2.25)
      dragTime = 0
    }
    dragTime = Math.min(1, dragTime + dt / 1.45)
    const t = T.MathUtils.smoothstep(dragTime, 0, 1)
    cub.x = T.MathUtils.lerp(fromX, toX, t)
    cub.y = ground(cub.x, cub.z) + 0.49 * scale
    const dx = p.x - cub.x,
      dz = p.z - cub.z
    const angle = Math.atan2(dx, dz) - yaw
    yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 10))
    pitch = T.MathUtils.damp(pitch, Math.atan2(cub.y - p.y, Math.hypot(dx, dz)), 10, dt)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    return {
      yaw,
      pitch,
      riding: false,
      near: false,
      label: null,
      hint:
        dragTime < 1
          ? 'Оттаскиваешь медвежонка на обочину…'
          : 'Путь свободен · Вернись к мотособаке',
    }
  }
  function reset() {
    dragTime = -1
    head.rotation.y = 0
    crossing = false
    elapsed = -1
    body.visible = true
    body.rotation.set(0, 0, 0)
    body.position.set(centerX - 2.55, bellyHeight + ground(centerX - 2.55, crossingZ), crossingZ)
    legs.forEach((l) => (l.rotation.z = 0))
    marks.forEach((m) => (m.visible = false))
  }
  reset()
  function advance(
    dt: number,
    bike: T.Vector3,
    speed: number,
    camera: T.PerspectiveCamera,
    yaw: number,
  ) {
    if (elapsed >= 0 || !body.visible) return false
    if (speed > 0 && bike.z <= crossingZ + 14) crossing = true
    if (!crossing) return false
    const p = body.position
    p.x += dt * 2.45
    p.y = ground(p.x, p.z) + bellyHeight + 0.024 * Math.sin(p.x * 12)
    head.rotation.y = -0.65 * Math.exp(-((p.x - centerX) ** 2) * 0.65)
    legs.forEach(
      (leg, i) => (leg.rotation.z = Math.sin(p.x * 6) * 0.5 * (i === 0 || i === 3 ? 1 : -1)),
    )
    if (p.x > centerX + 2.9) {
      body.visible = false
      return false
    }
    const forward = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const dx = bike.x + forward.x * 1.35 - p.x,
      dz = bike.z + forward.z * 1.35 - p.z
    if (speed < 3 || (dx / (0.36 + 0.99 * scale)) ** 2 + (dz / (0.39 + 0.49 * scale)) ** 2 > 1)
      return false
    elapsed = 0
    turn = yaw
    start.copy(camera.position)
    end.copy(bike)
    end.x += bike.x > trail(bike.z) ? -1.85 : 1.85
    end.z += 0.35
    end.y = ground(end.x, end.z) + 0.39
    marks.forEach((m) => (m.visible = true))
    blood(p, forward, true)
    blood(p, new T.Vector3(0, 0, 1), true)
    return true
  }
  function fall(camera: T.PerspectiveCamera, dt: number) {
    elapsed += dt
    const t = Math.min(1, elapsed / 0.73)
    const rise = T.MathUtils.smoothstep(elapsed, 1.12, 2.1)
    body.rotation.x = -1.52 * t * t
    body.position.z = crossingZ - 1.05 * t * (2 - t)
    body.position.y =
      ground(body.position.x, body.position.z) + T.MathUtils.lerp(bellyHeight, 0.49 * scale, t * t)
    const p = camera.position
    p.lerpVectors(start, end, t * (2 - t))
    p.y = start.y + (end.y - start.y) * t + 2.6 * t * (1 - t) + (1.69 - end.y) * rise
    const aim = Math.atan2(p.x - body.position.x, p.z - body.position.z)
    const yaw = turn + Math.atan2(Math.sin(aim - turn), Math.cos(aim - turn)) * t
    const pitch = -0.12 - 0.43 * Math.sin(Math.PI * t) - 0.24 * rise
    camera.rotation.set(pitch, yaw, (end.x > start.x ? 1 : -1) * 0.68 * t * (1 - rise), 'YXZ')
    return {
      yaw,
      pitch,
      riding: false,
      near: false,
      label: null,
      hint: 'Медвежонок! Тебя выбросило из седла',
    }
  }
  return {
    reset,
    advance,
    fall,
    blocking,
    nearby,
    drag,
    get dragging() {
      return dragTime >= 0 && dragTime < 1
    },
    get falling() {
      return elapsed >= 0 && elapsed < 2.1
    },
  }
}

export function bearModel(scene: T.Scene, adult: boolean) {
  const body = new T.Group()
  body.name = adult ? 'Медведь' : 'Медвежонок'
  const scale = adult ? 1.18 : 0.53
  const bellyHeight = 0.76 * scale
  body.scale.setScalar(scale)
  scene.add(body)
  const sphere = new T.SphereGeometry(1, 14, 10)
  const fur = new T.MeshStandardMaterial({ color: adult ? 0x62422c : 0x67432a, roughness: 1 })
  const dark = new T.MeshStandardMaterial({ color: 0x281b15 })
  const nose = new T.MeshStandardMaterial({ color: 0x100e0c })
  const muzzle = new T.MeshStandardMaterial({ color: 0xc29362 })
  const stain = new T.MeshStandardMaterial({ color: 0x830b12 })
  function part(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = new T.Mesh(sphere, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.castShadow = true
    body.add(m)
    return m
  }
  part(fur, 0, 0, 0, 0.85, 0.54, 0.49)
  part(fur, 0.42, 0.12, 0, 0.49, 0.45, 0.43)
  const head = new T.Group()
  head.position.set(0.82, 0.31, 0)
  if (adult) {
    head.scale.set(0.95, 0.77, 0.76)
    head.position.set(0.98, 0.13, 0)
    part(fur, 0.32, 0.28, 0, 0.54, 0.42, 0.49)
  }
  body.add(head)
  head.add(
    part(fur, 0, 0, 0, 0.48, 0.46, 0.45),
    part(muzzle, 0.36, -0.09, 0, 0.24, 0.18, adult ? 0.197 : 0.235),
    part(nose, 0.55, -0.03, 0, 0.09, 0.075, adult ? 0.102 : 0.13),
  )
  if (adult) {
    const jaw = part(dark, 0.38, -0.228, 0, 0.175, 0.064, 0.148)
    head.add(jaw)
    const ivory = new T.MeshStandardMaterial({ color: 0xeee1bc })
    const glint = new T.MeshBasicMaterial({ color: 0xa18b69 })
    for (const side of [-1, 1]) {
      const tooth = new T.Mesh(new T.ConeGeometry(0.019, 0.057, 8), ivory)
      tooth.rotation.z = Math.PI
      tooth.position.set(0.527, -0.222, side * 0.084)
      head.add(tooth, part(glint, 0.402, 0.072, 0.296 * side, 0.008, 0.009, 0.008))
      const brow = part(fur, 0.323, 0.138, 0.26 * side, 0.089, 0.056, 0.132)
      brow.rotation.x = side * 0.28
      head.add(brow)
    }
  }
  if (adult) {
    // Short, tapered locks follow the back and cheeks. One draw call per moving part.
    const tuft = new T.ConeGeometry(1, 1, 4)
    const coat = new T.MeshLambertMaterial()
    const stamp = new T.Object3D()
    function locks(
      parent: T.Group,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rz: number,
      count: number,
    ) {
      const hair = new T.InstancedMesh(tuft, coat, count)
      const tint = new T.Color()
      for (let i = 0; i < count; i++) {
        const angle = i * 2.39996,
          u = ((i + 0.5) / count) * 2 - 1,
          v = Math.sqrt(1 - u * u)
        const y = v * Math.cos(angle),
          z = v * Math.sin(angle)
        stamp.position.set(cx + rx * u, cy + ry * y, rz * z)
        stamp.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(u * 0.36 - 0.6, y * 0.45 - 0.42, z * 0.5).normalize(),
        )
        stamp.scale.set(0.023, 0.063 + 0.052 * (0.5 + 0.5 * Math.sin(i * 45)), 0.024)
        stamp.updateMatrix()
        hair.setMatrixAt(i, stamp.matrix)
        hair.setColorAt(
          i,
          tint.set(0x684731).multiplyScalar(0.82 + 0.34 * y + 0.22 * Math.sin(i * 14)),
        )
      }
      hair.raycast = () => {}
      parent.add(hair)
    }
    locks(body, 0, 0, 0.852, 0.545, 0.494, 900)
    locks(body, 0.32, 0.28, 0.545, 0.426, 0.495, 600)
    locks(head, -0.03, 0, 0.45, 0.46, 0.452, 480)
    for (const side of [-1, 1]) {
      const cheek = part(fur, 0.155, -0.095, side * 0.305, 0.245, 0.27, 0.15)
      head.add(cheek, part(dark, 0.625, -0.025, side * 0.055, 0.019, 0.02, 0.026))
    }
  }
  const legs: T.Group[] = []
  for (const s of [-1, 1]) {
    head.add(
      part(fur, -0.08, 0.38, s * 0.31, 0.16, 0.18, 0.145),
      part(dark, 0.005, 0.41, s * 0.33, 0.095, 0.105, 0.094),
      part(nose, 0.355, 0.06, s * 0.284, 0.054, 0.054, 0.054),
    )
    for (const x of [-0.49, 0.47]) {
      const leg = new T.Group()
      leg.position.set(x, -0.1, s * 0.28)
      body.add(leg)
      legs.push(leg)
      if (adult) {
        leg.add(part(fur, -0.04, -0.04, 0, 0.27, 0.355, 0.234))
        for (let i = -1; i <= 1; i++) {
          const claw = part(nose, 0.294, -0.578, i * 0.072, 0.078, 0.026, 0.023)
          claw.rotation.z = -0.29
          leg.add(claw)
        }
      }
      leg.add(part(fur, 0, -0.18, 0, 0.23, 0.37, 0.2), part(dark, 0.07, -0.53, 0, 0.24, 0.13, 0.18))
    }
  }
  const marks = [
    part(stain, 0.08, -0.49, 0.08, 0.42, 0.09, 0.28),
    part(stain, -0.55, -0.33, 0.16, 0.28, 0.14, 0.24),
    part(stain, 0, 0, 0.42, 0.55, 0.31, 0.11),
    part(stain, 0.44, 0.21, 0.4, 0.31, 0.27, 0.11),
    part(stain, -0.31, -0.27, 0.34, 0.28, 0.21, 0.11),
  ]
  return { body, head, legs, marks, scale, bellyHeight }
}
