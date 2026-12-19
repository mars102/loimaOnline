import * as T from 'three'
import { model } from '../../entities/WinterPerson'
import { bark } from '../../systems/MovementAudio'
import { walkingHeight } from './terrain'

function dog(parent: T.Group, coat: number) {
  const body = model(parent),
    dark = 0x271f1e,
    cream = 0xefd7ae
  body.add(coat, 0, 0.44, 0, 0.166, 0.19, 0.37)
  body.add(cream, 0, 0.46, 0.22, 0.141, 0.174, 0.139)
  const head = model(body.node, 0, 0.62, 0.27)
  head.add(coat, 0, 0, 0.03, 0.146, 0.16, 0.148)
  head.add(cream, 0, -0.041, 0.17, 0.09, 0.069, 0.118)
  head.add(dark, 0, -0.018, 0.265, 0.054, 0.039, 0.037)
  const legs = []
  for (const s of [-1, 1]) {
    head.add(dark, 0.098 * s, 0.13, 0, 0.052, 0.109, 0.046, -s * 0.3)
    head.add(dark, 0.076 * s, 0.034, 0.148, 0.019, 0.022, 0.018)
    for (const end of [-1, 1]) {
      const leg = model(body.node, s * 0.092, 0.38, end * 0.217)
      leg.add(coat, 0, -0.15, 0, 0.056, 0.195, 0.062)
      leg.add(cream, 0, -0.33, 0.02, 0.055, 0.05, 0.083)
      leg.finish()
      legs.push(leg.node)
    }
  }
  const tail = model(body.node, 0, 0.49, -0.27)
  tail.add(coat, 0, 0.09, -0.13, 0.052, 0.063, 0.193)
  tail.add(cream, 0, 0.14, -0.29, 0.047, 0.05, 0.075)
  tail.finish()
  head.finish()
  body.finish()
  return { root: body.node, head: head.node, legs, tail: tail.node }
}

export function villageDogs(scene: T.Scene, play = bark) {
  const group = new T.Group()
  scene.add(group)
  const dogs = [
    [-48, 38, 0.6, 0xb17542],
    [-56.88, 81.16, 0.62, 0x514539],
  ].map(([x, z, angle, coat], i) => {
    const actor = dog(group, coat)
    actor.root.name = i ? 'Дворовая собака' : 'Собака у поворота'
    actor.root.visible = false
    return { ...actor, x, z, angle, time: i * 2, alert: 0, near: false, bus: false, next: 0 }
  })
  let elapsed = 0
  function update(
    dt: number,
    camera: T.PerspectiveCamera,
    bus: T.Vector3 | undefined,
    riding: boolean,
  ) {
    elapsed += dt
    if (elapsed < 1 / 30) return false
    let changed = false
    for (const d of dogs) {
      const dx = d.x - camera.position.x,
        dz = d.z - camera.position.z,
        dist = Math.hypot(dx, dz)
      const busDistance = bus ? Math.hypot(bus.x - d.x, bus.z - d.z) : Infinity
      const passing = busDistance < (d.bus ? 21 : 15)
      const near = !riding && dist < (d.near ? 8 : 4)
      if ((passing && !d.bus) || (near && !d.near)) {
        d.alert = 2.4
        d.next = 2.4
      }
      d.near = near
      d.bus = passing
      d.alert = Math.max(0, d.alert - elapsed)
      changed ||= d.root.visible || dist < 44
      d.root.visible = dist < 44
      if (!d.root.visible) continue
      const target = passing ? bus : near ? camera.position : undefined
      const walking = !target && d.alert === 0
      if (walking) d.time += elapsed * 0.72
      const offset = 2.15 * Math.sin(d.time)
      const p = d.root.position
      p.set(d.x + offset * Math.cos(d.angle), 0, d.z - offset * Math.sin(d.angle))
      p.y = walkingHeight(p.x, p.z)
      const yaw = target
        ? Math.atan2(target.x - p.x, target.z - p.z)
        : d.angle + (Math.sign(Math.cos(d.time)) * Math.PI) / 2
      const turn = yaw - d.root.rotation.y
      d.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-elapsed * 9))
      const swing = walking ? 0.45 * Math.sin(offset * 6) * Math.abs(Math.cos(d.time)) : 0
      d.legs.forEach((leg, i) => (leg.rotation.x = i === 0 || i === 3 ? swing : -swing))
      d.tail.rotation.y = Math.sin(d.time * 7 + d.alert * 14) * 0.53
      d.head.rotation.x = walking ? 0.17 + 0.14 * Math.sin(d.time * 4) : -0.14
      if (d.next > 1.3 && d.alert <= d.next && d.alert > 0) {
        play(
          dist,
          (dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y)) / Math.max(dist, 1),
          d === dogs[0] ? 0.87 : 1.16,
        )
        d.head.rotation.x = -0.42
        d.next -= 0.48
      }
    }
    elapsed = 0
    return changed
  }
  return { group, update }
}
