import type { StagPose } from '../stores/profile'
import * as T from 'three'

export function createStag(scene: T.Scene) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  root.name = 'Forest stag'
  scene.add(root)
  root.add(body)
  body.add(head)
  head.position.set(0.49, 0.12, 0)
  const brown = new T.MeshStandardMaterial({ color: 0x95532f }),
    dark = new T.MeshStandardMaterial({ color: 0x492c21 }),
    cream = new T.MeshStandardMaterial({ color: 0xe8c69b }),
    black = new T.MeshStandardMaterial({ color: 0x16100f })
  const sphere = new T.SphereGeometry(1, 16, 12)
  function oval(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    const m = new T.Mesh(sphere, mat)
    m.position.set(x, y, z)
    m.scale.set(a, b, c)
    parent.add(m)
    return m
  }
  function link(
    parent: T.Object3D,
    mat: T.Material,
    from: number[],
    to: number[],
    a: number,
    b: number,
  ) {
    const v = new T.Vector3().fromArray(from),
      w = new T.Vector3().fromArray(to)
    const m = new T.Mesh(new T.CylinderGeometry(b, a, v.distanceTo(w), 9), mat)
    m.position.lerpVectors(v, w, 0.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), w.sub(v).normalize())
    parent.add(m)
  }
  oval(body, brown, 0, 0, 0, 0.79, 0.34, 0.264)
  oval(body, cream, -0.66, 0.018, 0, 0.134, 0.217, 0.195)
  oval(body, cream, -0.04, -0.178, 0, 0.54, 0.159, 0.216)
  oval(body, brown, -0.74, 0.116, 0, 0.129, 0.054, 0.072).rotation.z = 0.62
  oval(head, dark, 0.128, 0.21, 0, 0.214, 0.425, 0.193).rotation.z = -0.49
  oval(head, cream, 0.28, 0.222, 0, 0.098, 0.276, 0.143).rotation.z = -0.48
  oval(head, brown, 0.31, 0.566, 0, 0.225, 0.161, 0.135)
  oval(head, brown, 0.473, 0.497, 0, 0.195, 0.099, 0.094).rotation.z = -0.37
  oval(head, black, 0.642, 0.448, 0, 0.056, 0.049, 0.079)
  const legs: T.Group[] = []
  for (const s of [-1, 1]) {
    oval(head, black, 0.388, 0.586, 0.12 * s, 0.026, 0.026, 0.018)
    oval(head, brown, 0.208, 0.703, 0.144 * s, 0.069, 0.154, 0.052).rotation.x = 0.94 * s
    const fork = [0.254, 0.864, 0.196 * s]
    link(head, cream, [0.296, 0.665, 0.065 * s], fork, 0.033, 0.026)
    link(head, cream, fork, [0.013, 1.094, 0.33 * s], 0.026, 0.009)
    link(head, cream, fork, [0.389, 1.041, 0.182 * s], 0.021, 0.003)
    link(head, cream, [0.135, 0.98, 0.26 * s], [0.166, 1.185, 0.29 * s], 0.018, 0.003)
    link(head, cream, [0.074, 1.035, 0.307 * s], [0.039, 1.214, 0.38 * s], 0.014, 0.002)
    for (const end of [-1, 1]) {
      const leg = new T.Group()
      leg.position.set(end * 0.47, 0, s * 0.14)
      legs.push(leg)
      body.add(leg)
      oval(leg, brown, 0, -0.093, 0, 0.157, 0.29, 0.117)
      const knee = [end < 0 ? 0.089 : -0.023, -0.46, 0],
        hock = [end < 0 ? -0.086 : 0, -0.669, 0]
      link(leg, brown, [0, -0.22, 0], knee, 0.099, 0.055)
      link(leg, dark, knee, hock, 0.056, 0.035)
      link(leg, dark, hock, [0, -0.912, 0], 0.035, 0.026)
      oval(leg, black, 0.018, -0.93, 0, 0.073, 0.047, 0.044)
    }
  }
  let delay = 0,
    angle = 0,
    centerX = 0,
    centerZ = 0
  let time = 0,
    fall = -1
  let remote: StagPose | null | undefined
  let alarm = 0,
    noise = false
  function pose(dt: number, pace: number, headAngle: number) {
    const stride = Math.sin(time * (pace > 1 ? 12 : 5.4))
    body.position.y = 1.25 + 0.03 * Math.abs(stride) * pace
    head.rotation.z = T.MathUtils.damp(head.rotation.z, headAngle, 6, dt)
    head.rotation.y = 0.17 * Math.sin(time * 2.7)
    legs.forEach((leg, i) => (leg.rotation.z = stride * (i === 0 || i === 3 ? 0.28 : -0.28) * pace))
  }
  function update(dt: number, player: T.Vector3, clear?: (x: number, z: number) => boolean) {
    if (remote !== undefined && fall < 0) {
      if (!remote?.visible) {
        root.visible = false
        return
      }
      const blend = root.visible ? 1 - Math.exp(-dt * 12) : 1
      root.visible = true
      root.position.x += (remote.x - root.position.x) * blend
      root.position.z += (remote.z - root.position.z) * blend
      const turn = remote.yaw - Math.PI / 2 - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
      time += dt
      pose(
        dt,
        remote.mode === 'flee' ? 1.5 : remote.mode === 'walk' ? 1 : 0,
        remote.mode === 'graze' ? -0.68 : remote.mode === 'walk' ? -0.1 : 0.24,
      )
      return
    }
    if (!root.visible) {
      if (delay <= 0) return
      delay -= dt
      if (delay > 0) return
      root.visible = true
    }
    if (fall >= 0) {
      fall += dt
      const t = T.MathUtils.smoothstep(fall, 0, 0.76)
      body.rotation.x = (t * Math.PI) / 2
      body.position.y = 1.25 - 0.77 * t
      return
    }
    time += dt
    const near = root.position.distanceTo(player)
    if (time > 1.5 && (near < 3.6 || (noise && near < 25)) && alarm <= 0) {
      alarm = 3.6
      angle = Math.atan2(root.position.z - player.z, root.position.x - player.x)
    }
    noise = false
    alarm = Math.max(0, alarm - dt)
    const flee = alarm > 2,
      alert = alarm > 0 || near < 5
    const grazing = !alert && time % 12 > 8
    const across = 1.7 * Math.sin(time * 0.6)
    const x = centerX - across * Math.sin(angle),
      z = centerZ + across * Math.cos(angle)
    const dx = x - root.position.x,
      dz = z - root.position.z
    const direction = flee ? angle : Math.atan2(dz, dx)
    const step = flee ? dt * 4.4 : alert || grazing ? 0 : Math.min(dt * 1.35, Math.hypot(dx, dz))
    if (step > 0)
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.52, -1.52]) {
        const next = direction + turn
        const nx = root.position.x + step * Math.cos(next),
          nz = root.position.z + step * Math.sin(next)
        if (clear && !clear(nx, nz)) continue
        root.rotation.y = -next
        root.position.set(nx, 0, nz)
        break
      }
    pose(dt, flee ? 1.5 : step ? 1 : 0, grazing ? -0.68 : alert ? 0.24 : -0.1)
  }
  function reset() {
    remote = undefined
    alarm = 0
    noise = false
    time = 0
    root.userData.dead = false
    fall = -1
    body.rotation.x = 0
    root.visible = false
    delay = 0
  }
  reset()
  return {
    root,
    update,
    reset,
    observe(value: StagPose | null | undefined) {
      remote = value
    },
    scare() {
      if (root.visible) noise = true
    },
    summon(x: number, z: number, bearing: number) {
      if (root.userData.dead || delay > 0 || root.visible) return false
      centerX = x
      centerZ = z
      angle = bearing
      root.position.set(x + 2.7 * Math.cos(angle), 0, z + 2.7 * Math.sin(angle))
      delay = 1.35
      return true
    },
    get summoned() {
      return delay > 0 || root.visible || !!remote || root.userData.dead === true
    },
    get alive() {
      return root.visible && fall < 0
    },
    fall() {
      root.userData.dead = true
      root.visible = true
      delay = 0
      fall = 0
    },
  }
}
