import * as T from 'three'
import { climate } from '../Weather'
import { snowflake } from '../snowflake'
import type { Ground } from './Impacts'

export function snowSpray(scene: T.Scene, bike: T.Group, ground: Ground) {
  const max = 144
  const particles = Array.from({ length: max }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
  }))
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  const cloud = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: snowflake(),
      size: 0.23,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      color: 0xe1ecff,
    }),
  )
  cloud.name = 'Снежный шлейф'
  cloud.frustumCulled = false
  scene.add(cloud)
  let cursor = 0,
    budget = 0
  function reset() {
    for (const a of particles) a.life = 0
    budget = cursor = 0
    cloud.visible = false
    geometry.setDrawRange(0, 0)
  }
  reset()
  function update(dt: number, speed: number) {
    const force = Math.min(1, Math.abs(speed) / 12)
    if (force < 0.06 && !cloud.visible) return
    const sx = Math.sin(bike.rotation.y),
      sz = Math.cos(bike.rotation.y),
      dir = Math.sign(speed)
    budget += force < 0.06 ? 0 : dt * force * 230 * climate.particles
    while (budget >= 1) {
      budget--
      const a = particles[cursor]
      cursor = (cursor + 1) % max
      const side = Math.random() < 0.5 ? -1 : 1,
        lateral = side * (0.21 + Math.random() * 0.15)
      const x = bike.position.x + sx * dir * 0.95 + sz * lateral,
        z = bike.position.z + sz * dir * 0.95 - sx * lateral
      a.p.set(x, ground(x, z) + 0.08, z)
      const spread = side * (0.5 + Math.random() * 1.7),
        kick = dir * (1 + Math.random() * 3) * force
      a.v.set(sx * kick + sz * spread, 0.8 + force * Math.random() * 2.5, sz * kick - sx * spread)
      a.life = 0.32 + Math.random() * 0.3
    }
    let count = 0
    for (const a of particles) {
      if (a.life <= 0) continue
      a.life -= dt
      a.v.y -= dt * 9.81
      a.p.addScaledVector(a.v, dt)
      if (a.life > 0) positions.setXYZ(count++, a.p.x, a.p.y, a.p.z)
    }
    cloud.visible = count > 0
    geometry.setDrawRange(0, count)
    positions.needsUpdate = true
  }
  return { reset, update }
}
