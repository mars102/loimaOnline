import * as T from 'three'
import { model, winterPerson } from '../../entities/WinterPerson'
import { walkingHeight } from './terrain'

type Stop = [x: number, z: number, pause?: number]
export const routes: Stop[][] = [
  [
    [-3, 10],
    [-1.53, 13.28, 5],
    [-3, 10],
    [-5, 7],
    [-13, 2],
    [-11, -2.5, 6],
    [-8, 2],
    [-4, 6],
  ],
  [
    [1, 8],
    [6, 5],
    [18, 0],
    [33, -6],
    [43, -12, 4],
    [33, -5],
    [18, 1],
    [9, 4],
    [3, 7, 3],
  ],
  [
    [-19, 3],
    [-21, 1.8, 5],
    [-15, -1],
    [-9, -3],
    [-6, -1],
    [-12, 3],
    [-17, 4],
  ],
  [
    [-35, 6],
    [-38, 3, 6],
    [-45, 7],
    [-54, 12],
    [-52, 17, 5],
    [-41, 10],
    [-32, 5],
    [-32, 2, 4],
  ],
  [
    [-6, 10],
    [-6, 14, 3],
    [-13, 16],
    [-26, 21],
    [-34, 25, 5],
    [-26, 19],
    [-14, 14],
    [-9, 9],
  ],
  [
    [12, -6],
    [21, -10],
    [34, -16],
    [42, -20, 4],
    [32, -14],
    [17, -7],
    [5, -2],
    [1, -1, 4],
    [4, -4],
  ],
]
const villagers = [
  ['Нина', 2, 0x993848, 0xf5dfbd, 1.04],
  ['Михаил', 1, 0x346458, 0xe29235, 1.38],
  ['Ирина', 2, 0xca7844, 0x613451, 1.19],
  ['Семён', 0, 0x364459, 0x85827c, 0.97],
  ['Валентина', 2, 0x584b78, 0xcacdd2, 1.1],
  ['Антон', 1, 0x52632d, 0x952c30, 1.51],
] as const

export function residents(scene: T.Scene, software: boolean) {
  const group = new T.Group()
  group.name = 'Жители Лоймы'
  scene.add(group)
  const people = villagers.map(([name, style, coat, hat, speed], i) => {
    const path = routes[i]
    const [x, z] = path[0]
    const person = winterPerson(group, name, style, coat, hat, x, walkingHeight(x, z), z)
    person.body.scale.multiplyScalar(0.94 + i * 0.012)
    person.body.visible = false
    const bag = i % 2 === 0 ? model(person.body, 0.342, 0.807, 0.048) : undefined
    if (bag) {
      for (const s of [-1, 1])
        bag.add(0x513927, s * 0.031, -0.072, 0, 0.013, 0.087, 0.014, s * 0.41)
      bag.add(i === 2 ? 0x34686a : 0xb9844b, 0, -0.254, 0, 0.091, 0.119, 0.156, 0, true)
      bag.add(0xefdbab, 0, -0.216, 0, 0.093, 0.017, 0.159, 0, true)
      bag.finish()
    }
    person.body.rotation.y = Math.atan2(path[1][0] - x, path[1][1] - z)
    let duration = 0
    const legsOfRoute = path.map(([x, z], i) => {
      const [endX, endZ, pause = 0] = path[(i + 1) % path.length]
      const travel = Math.hypot(endX - x, endZ - z) / speed
      const start = duration
      duration += travel + pause
      return { x, z, endX, endZ, travel, start, end: duration }
    })
    return {
      ...person,
      duration,
      legsOfRoute,
      path,
      bag: bag?.node,
      speed,
      next: 1,
      pause: 0,
      phase: i,
    }
  })
  const forward = new T.Vector3()
  let last = -1
  function update(
    now: number,
    camera: T.PerspectiveCamera,
    enabled: boolean,
    blockedByCar?: (x: number, z: number) => boolean,
    shared?: number,
  ) {
    if (!enabled) {
      last = -1
      return false
    }
    if (last >= 0 && now - last < (software ? 150 : 40)) return false
    const dt = last < 0 ? 0 : Math.min(0.2, (now - last) / 1000)
    last = now
    camera.getWorldDirection(forward)
    let changed = false
    for (const person of people) {
      const { path, body, head, legs, left, arm, bag, speed } = person
      const p = body.position
      if (shared !== undefined) {
        const time = shared % person.duration
        const leg = person.legsOfRoute.find((l) => time < l.end)!
        const fraction = leg.travel ? Math.min(1, (time - leg.start) / leg.travel) : 1
        p.x = T.MathUtils.lerp(leg.x, leg.endX, fraction)
        p.z = T.MathUtils.lerp(leg.z, leg.endZ, fraction)
        body.rotation.y = Math.atan2(leg.endX - leg.x, leg.endZ - leg.z)
        person.next = (person.legsOfRoute.indexOf(leg) + 1) % path.length
        person.pause = fraction === 1 ? leg.end - time : 0
        person.phase = time * speed * 5.45
      }
      const [x, z, pause = 0] = path[person.next]
      const dx = x - p.x,
        dz = z - p.z,
        dist = Math.hypot(dx, dz)
      const cx = camera.position.x - p.x,
        cz = camera.position.z - p.z
      const distance = Math.hypot(cx, cz)
      const blocked = distance < 1.18 && dx * cx + dz * cz > 0
      const waiting = person.pause > 0 || (shared === undefined && blocked)
      let step = waiting ? 0 : Math.min(dist, dt * speed)
      if (shared === undefined) {
        person.pause = Math.max(0, person.pause - dt)
        if (step > 0 && blockedByCar?.(p.x + (dx * step) / dist, p.z + (dz * step) / dist)) step = 0
        if (step > 0) {
          p.x += (dx * step) / dist
          p.z += (dz * step) / dist
          person.phase += step * 5.45
          const turn = Math.atan2(dx, dz) - body.rotation.y
          body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
        }
        if (dist <= step) {
          person.pause = pause
          person.next = (person.next + 1) % path.length
        }
      }
      const visible = distance < (software ? 17 : 48) && cx * forward.x + cz * forward.z < 1.5
      changed ||= visible || body.visible
      body.visible = visible
      const swing = step ? Math.sin(person.phase) : 0
      p.y = walkingHeight(p.x, p.z) + 0.018 + 0.025 * Math.abs(swing)
      if (!visible) continue
      legs[0].rotation.x = 0.37 * swing
      legs[1].rotation.x = -0.37 * swing
      left.rotation.x = -0.29 * swing
      arm.rotation.x = (bag ? 0.06 : 0.29) * swing
      if (bag) bag.rotation.x = 0.12 * swing
      const gaze = Math.atan2(cx, cz) - body.rotation.y
      head.rotation.y =
        distance < 3 && Math.cos(gaze) > 0
          ? 0.68 * Math.sin(gaze)
          : Math.sin(now * 0.0016 + person.phase) * (waiting ? 0.38 : 0.09)
      head.rotation.x = 0.04 * Math.sin(now * 0.002 + person.phase)
    }
    return changed
  }
  return { group, update }
}
