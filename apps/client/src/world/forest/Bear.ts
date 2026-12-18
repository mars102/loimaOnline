import * as T from 'three'
import type { Ground } from './Impacts'

export function createBear(
  scene: T.Scene,
  ground: Ground,
  blood: (p: T.Vector3, d: T.Vector3, large: boolean) => void,
) {
  const body = new T.Group()
  body.name = 'Медведь'
  scene.add(body)
  const sphere = new T.SphereGeometry(1, 14, 10)
  const fur = new T.MeshStandardMaterial({ color: 0x513423, roughness: 1 })
  const dark = new T.MeshStandardMaterial({ color: 0x281b15 })
  const nose = new T.MeshStandardMaterial({ color: 0x100e0c })
  const muzzle = new T.MeshStandardMaterial({ color: 0x976d48 })
  const stain = new T.MeshStandardMaterial({ color: 0x830b12 })
  function part(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = new T.Mesh(sphere, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.castShadow = true
    body.add(m)
    return m
  }
  part(fur, 0, 0, 0, 0.99, 0.54, 0.49)
  part(fur, 0.49, 0.18, 0, 0.5, 0.5, 0.46)
  part(fur, 0.94, 0.18, 0, 0.4, 0.36, 0.36)
  part(muzzle, 1.22, 0.09, 0, 0.29, 0.18, 0.21)
  part(nose, 1.46, 0.14, 0, 0.09, 0.08, 0.14)
  const legs: T.Group[] = []
  for (const s of [-1, 1]) {
    part(fur, 0.86, 0.49, s * 0.23, 0.13, 0.15, 0.11)
    part(dark, 0.92, 0.51, s * 0.25, 0.09, 0.09, 0.08)
    part(nose, 1.22, 0.26, s * 0.21, 0.045, 0.045, 0.045)
    for (const x of [-0.59, 0.57]) {
      const leg = new T.Group()
      leg.position.set(x, -0.12, s * 0.28)
      body.add(leg)
      legs.push(leg)
      leg.add(part(fur, 0, -0.21, 0, 0.23, 0.43, 0.2), part(dark, 0.07, -0.63, 0, 0.24, 0.13, 0.18))
    }
  }
  const marks = [
    part(stain, 0.08, -0.49, 0.08, 0.42, 0.09, 0.28),
    part(stain, -0.55, -0.33, 0.16, 0.28, 0.14, 0.24),
    part(stain, 0, 0, 0.42, 0.55, 0.31, 0.11),
    part(stain, 0.44, 0.21, 0.4, 0.31, 0.27, 0.11),
    part(stain, -0.31, -0.27, 0.34, 0.28, 0.21, 0.11),
  ]
  let crossing = false,
    elapsed = -1
  const start = new T.Vector3(),
    end = new T.Vector3()
  let turn = 0
  function reset() {
    crossing = false
    elapsed = -1
    body.visible = true
    body.rotation.set(0, 0, 0)
    body.position.set(-2.55, 0.88 + ground(-2.55, -18), -18)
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
    if (speed > 0 && bike.z <= -4) crossing = true
    if (!crossing) return false
    const p = body.position
    p.x += dt * 2.45
    p.y = ground(p.x, p.z) + 0.88 + 0.045 * Math.sin(p.x * 8)
    legs.forEach(
      (leg, i) => (leg.rotation.z = Math.sin(p.x * 4) * 0.5 * (i === 0 || i === 3 ? 1 : -1)),
    )
    if (p.x > 2.9) {
      body.visible = false
      return false
    }
    const forward = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const dx = bike.x + forward.x * 1.35 - p.x,
      dz = bike.z + forward.z * 1.35 - p.z
    if (speed < 3 || (dx / 1.35) ** 2 + (dz / 0.88) ** 2 > 1) return false
    elapsed = 0
    turn = yaw
    start.copy(camera.position)
    end.copy(bike)
    end.x += bike.x > 0 ? -1.85 : 1.85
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
    body.position.z = -18 - 1.05 * t * (2 - t)
    body.position.y = ground(body.position.x, body.position.z) + 0.88 - 0.36 * t * t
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
      hint: 'Медведь! Тебя выбросило из седла',
    }
  }
  return {
    reset,
    advance,
    fall,
    get falling() {
      return elapsed >= 0 && elapsed < 2.1
    },
  }
}
