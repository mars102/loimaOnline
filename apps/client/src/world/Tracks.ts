import { climate } from './Weather'
import * as T from 'three'
import type { Ground } from './forest/Impacts'

export function tracks(scene: T.Scene, ground: Ground) {
  const marks = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 5),
    new T.MeshLambertMaterial({ color: 0x7087a1 }),
    720,
  )
  marks.name = 'Следы на снегу'
  marks.frustumCulled = false
  marks.count = 0
  marks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(marks)
  const dummy = new T.Object3D()
  const birth = new Float64Array(marks.instanceMatrix.count)
  let lastSnow = 0
  function cover() {
    if (climate.accumulated - lastSnow < 0.75) return
    lastSnow = climate.accumulated
    const data = marks.instanceMatrix.array
    for (let i = 0; i < marks.count; i++) {
      const depth = T.MathUtils.smoothstep(lastSnow - birth[i], 3, 34)
      data[i * 16 + 5] = 0.023 * (1 - depth)
      if (depth === 1) data[i * 16 + 13] = -5
    }
    marks.instanceMatrix.needsUpdate = true
  }
  let cursor = 0
  const last = new Map<number, T.Vector3>()
  function imprint(x: number, z: number, yaw: number, w: number, d: number) {
    dummy.position.set(x, ground(x, z) + 0.009, z)
    dummy.rotation.y = yaw
    dummy.scale.set(w, 0.023, d)
    dummy.updateMatrix()
    birth[cursor] = climate.accumulated
    marks.setMatrixAt(cursor, dummy.matrix)
    cursor = (cursor + 1) % marks.instanceMatrix.count
    marks.count = Math.min(marks.count + 1, marks.instanceMatrix.count)
    marks.instanceMatrix.needsUpdate = true
  }
  function move(id: number, p: T.Vector3, kind: 'boot' | 'sled' | 'paw') {
    if (id === 0) cover()
    const prev = last.get(id)
    if (!prev) {
      last.set(id, new T.Vector3(p.x, 0, p.z))
      return
    }
    const dx = p.x - prev.x,
      dz = p.z - prev.z,
      d = Math.hypot(dx, dz)
    const stride = kind === 'sled' ? 0.21 : kind === 'boot' ? 0.53 : 0.42
    if (d < stride) return
    if (d > 1.5) {
      prev.set(p.x, 0, p.z)
      return
    }
    const yaw = Math.atan2(dx, dz)
    for (let i = 0; i < Math.floor(d / stride); i++) {
      prev.x += (dx * stride) / d
      prev.z += (dz * stride) / d
      prev.y = prev.y === 1 ? -1 : 1
      if (kind === 'sled') {
        for (const side of [-1, 1])
          imprint(
            prev.x + (side * 0.32 * dz) / d,
            prev.z - (side * 0.32 * dx) / d,
            yaw,
            0.068,
            0.19,
          )
        imprint(prev.x, prev.z, yaw, 0.23, 0.048)
      } else {
        const foot = kind === 'boot'
        const side = prev.y * (foot ? 0.105 : 0.055)
        imprint(
          prev.x + (side * dz) / d,
          prev.z - (side * dx) / d,
          yaw,
          foot ? 0.068 : 0.049,
          foot ? 0.15 : 0.06,
        )
      }
    }
  }
  return {
    move,
    reset() {
      last.clear()
      cursor = marks.count = 0
    },
  }
}
