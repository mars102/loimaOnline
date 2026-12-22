import { boarding, createBus, stopSign } from './Bus'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { climate } from '../Weather'
import { trafficSound } from '../../systems/MovementAudio'

function vehicle(wagon: boolean) {
  const root = new T.Group()
  root.name = wagon ? 'Универсал' : 'Седан'
  const paint = wagon ? 0xd4c597 : 0x9a3232,
    glass = 0x20323f,
    rubber = 0x1c2026,
    steel = 0xa8afb2
  const lamps = new T.MeshBasicMaterial({ color: 0xffe6ac })
  const tail = new T.MeshBasicMaterial({ color: 0x9a1912 })
  const shapes = new Map<number | T.Material, T.BufferGeometry[]>()
  function panel(
    c: number | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    tilt = 0,
  ) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d).toNonIndexed()
    g.rotateX(tilt).translate(x, y, z)
    if (!shapes.has(c)) shapes.set(c, [])
    shapes.get(c)!.push(g)
  }
  panel(paint, 0, 0.68, 0, 1.76, 0.67, 4.24, 0.095)
  const rear = wagon ? -1.98 : -1.35
  panel(paint, 0, 1.22, (rear + 0.91) / 2, 1.62, 0.65, 0.91 - rear, 0.08)
  panel(glass, 0, 1.245, 0.936, 1.51, 0.542, 0.055, 0, -0.36)
  panel(glass, 0, 1.246, rear - 0.025, 1.5, 0.5, 0.055, 0, 0.14)
  panel(paint, 0, 1.537, (rear + 0.8) / 2, 1.67, 0.094, 0.8 - rear, 0.035)
  panel(0xe4ecf1, 0, 1.589, (rear + 0.8) / 2, 1.59, 0.046, 0.73 - rear, 0.02)
  panel(rubber, 0, 0.761, 2.13, 0.91, 0.233, 0.038)
  for (let i = 0; i < 4; i++) panel(steel, 0, 0.68 + i * 0.052, 2.155, 0.86, 0.011, 0.014)
  for (const s of [-1, 1]) {
    panel(rubber, 0, 0.491, 2.12 * s, 1.81, 0.131, 0.15, 0.035)
    panel(0xe7e2cc, 0, 0.529, 2.204 * s, 0.47, 0.108, 0.018)
    panel(lamps, s * 0.656, 0.767, 2.128, 0.353, 0.176, 0.045)
    panel(tail, s * 0.658, 0.756, -2.131, 0.36, 0.19, 0.04)
    panel(glass, s * 0.813, 1.247, 0.354, 0.025, 0.44, 0.91)
    panel(glass, s * 0.813, 1.247, -0.712, 0.025, 0.44, 0.986)
    if (wagon) panel(glass, s * 0.813, 1.247, -1.59, 0.025, 0.44, 0.56)
    panel(rubber, s * 0.919, 1.085, 0.76, 0.234, 0.135, 0.12, 0.04)
    panel(rubber, s * 0.885, 0.63, 0, 0.018, 0.052, 3.98)
    for (const z of [0.05, -1]) panel(steel, s * 0.891, 0.88, z, 0.025, 0.04, 0.16)
  }
  for (const [color, pieces] of shapes) {
    const material =
      typeof color === 'number' ? new T.MeshStandardMaterial({ color, roughness: 0.57 }) : color
    root.add(new T.Mesh(mergeGeometries(pieces), material))
  }
  const wheels: T.Group[] = []
  const tyre = new T.CylinderGeometry(0.346, 0.346, 0.215, 16).rotateZ(Math.PI / 2)
  const rim = new T.CylinderGeometry(0.208, 0.208, 0.228, 12).rotateZ(Math.PI / 2)
  const black = new T.MeshStandardMaterial({ color: rubber }),
    metal = new T.MeshStandardMaterial({ color: steel })
  const spoke = new T.BoxGeometry(0.235, 0.055, 0.31)
  for (const s of [-1, 1])
    for (const z of [-1.34, 1.34]) {
      const wheel = new T.Group()
      wheel.position.set(0.804 * s, 0.35, z)
      wheel.add(new T.Mesh(tyre, black), new T.Mesh(rim, metal), new T.Mesh(spoke, black))
      wheels.push(wheel)
      root.add(wheel)
    }
  return { root, tail, wheels }
}

// Two stop-to-stop runs, the second crosses the edge of the village.
// A trapezoidal velocity profile keeps braking independent of frame rate.
function timetable(length: number) {
  const wait = 9.6,
    speed = 7.4,
    ramp = 2.4
  const first = 48 / speed + ramp
  const terminal = wait + first
  const period = terminal + wait + (length - 48) / speed + ramp
  return (seconds: number) => {
    const phase = seconds % period
    const returning = phase >= terminal
    const time = returning ? phase - terminal : phase
    const duration = returning ? period - terminal - wait : first
    const t = Math.max(0, time - wait)
    const v = speed * Math.min(1, t / ramp, (duration - t) / ramp)
    const distance =
      t < ramp
        ? (speed * t * t) / (2 * ramp)
        : speed * (t - ramp / 2 + Math.max(0, t - duration + ramp) ** 2 / (2 * ramp))
    return {
      distance: (returning ? 48 : 0) + distance,
      speed: v,
      dwell: returning ? wait : Math.min(time, wait),
      arrival: returning && time < wait ? time : 0,
      exitAt: seconds - phase + terminal + 8.4,
    }
  }
}

export function traffic(
  scene: T.Scene,
  lane: T.CatmullRomCurve3,
  software: boolean,
  stopCenter?: T.Vector3,
) {
  const group = new T.Group()
  group.name = 'Движение на Лальск'
  scene.add(group)
  const length = lane.getLength()
  const middle =
    (lane
      .getSpacedPoints(400)
      .reduce((best, p, i) => (Math.abs(p.x) < Math.abs(best.x) ? { x: p.x, i } : best), {
        x: Infinity,
        i: 0,
      }).i *
      length) /
    400
  const bus = stopCenter ? createBus() : undefined
  const station = stopCenter
    ? lane
        .getSpacedPoints(1000)
        .reduce(
          (best, p, i) =>
            p.distanceToSquared(stopCenter) < best.dist
              ? { dist: p.distanceToSquared(stopCenter), d: (i * length) / 1000 }
              : best,
          { dist: Infinity, d: 0 },
        ).d + 2.75
    : 0
  const schedule = timetable(length)
  let exitAt = Infinity,
    scheduledExit = Infinity,
    exitDue = false
  let dwell = 0
  const destination = station - 48
  let riding = false,
    arrival = 0
  const doorPoint = new T.Vector3()
  function canBoard(p: T.Vector3) {
    if (!bus || riding || dwell < 0.8 || dwell >= 8.5) return false
    doorPoint.copy(p).sub(bus.root.position).applyAxisAngle(up, -bus.root.rotation.y)
    return doorPoint.x < -1.32 && Math.hypot(doorPoint.x + 1.3, doorPoint.z - 2.75) < 4.8
  }
  const up = new T.Vector3(0, 1, 0)
  function board(p: T.Vector3) {
    if (!bus || !canBoard(p)) return false
    riding = true
    exitAt = scheduledExit
    bus.cabin(true)
    return true
  }
  function rideView(camera: T.PerspectiveCamera, yaw: number, pitch: number) {
    if (!riding || !bus) return
    const angle = bus.root.rotation.y
    camera.position.set(-0.31, 1.99, 0.64).applyAxisAngle(up, angle).add(bus.root.position)
    camera.rotation.set(pitch, angle + Math.PI + yaw, 0, 'YXZ')
  }
  function leave(p: T.Vector3) {
    if (!bus || !riding || (!exitDue && arrival < 0.8)) return false
    const saved = cars[2].d
    if (exitDue) {
      cars[2].d = destination
      place(cars[2])
    }
    p.set(-3.37, 0, 2.75).applyAxisAngle(up, bus.root.rotation.y).add(bus.root.position)
    if (exitDue) {
      cars[2].d = saved
      place(cars[2])
    }
    exitDue = false
    riding = false
    bus.cabin(false)
    return true
  }
  function prompt(p: T.Vector3) {
    if (riding)
      return arrival >= 0.8
        ? 'F · Выйти на остановке'
        : dwell < 9.6
          ? 'ПАЗ · Посадка'
          : 'ПАЗ · До остановки ' + Math.ceil(Math.max(0, cars[2].d - destination)) + ' м'
    if (canBoard(p)) return 'F · Сесть в ПАЗ'
    return ''
  }
  const cars = (bus ? [1, -1, -1] : [1, -1]).map((dir, i) => ({
    ...((i === 2 && bus) || vehicle(i === 1)),
    half: i === 2 ? 3.56 : 2.17,
    width: i === 2 ? 1.32 : 0.87,
    dir,
    d: i === 2 ? station + 34 : middle - dir * (i ? 68 : 32),
    speed: 0,
    limit: i ? 7.4 : 8.6,
    last: new T.Vector3(),
    sound: trafficSound(i),
  }))
  const tangent = new T.Vector3()
  function place(car: (typeof cars)[number]) {
    const t = car.d / length
    lane.getTangentAt(t, tangent).multiplyScalar(car.dir)
    lane.getPointAt(t, car.root.position)
    car.root.position.x -= tangent.z * 1.63
    car.root.position.z += tangent.x * 1.63
    car.root.position.y = 0.017
    car.root.rotation.y = Math.atan2(tangent.x, tangent.z)
  }
  for (const car of cars) {
    place(car)
    car.last.copy(car.root.position)
    group.add(car.root)
  }
  const service = bus ? boarding(group, bus.door) : undefined
  if (service) {
    const coach = cars[2]
    const start = coach.d
    coach.d = station
    place(coach)
    service.platform.position.copy(coach.root.position)
    service.platform.rotation.copy(coach.root.rotation)
    coach.d = destination
    place(coach)
    const terminal = new T.Group()
    terminal.position.copy(coach.root.position)
    terminal.rotation.copy(coach.root.rotation)
    group.add(terminal)
    stopSign(terminal)
    coach.d = start
    place(coach)
  }
  const lamp = new T.SpotLight(0xffe1ad, 0, 16, 0.47, 0.6, 1.45)
  if (!software) scene.add(lamp, lamp.target)
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(0.155, 1.04).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x475873,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
    480,
  )
  marks.count = 0
  marks.frustumCulled = false
  marks.name = 'Колея автомобилей'
  if (!software) scene.add(marks)
  const mark = new T.Object3D()
  let cursor = 0
  const snow = new Float64Array(480)
  function track(car: (typeof cars)[number]) {
    const p = car.root.position
    if (p.distanceToSquared(car.last) < 1) return
    const angle = Math.atan2(p.x - car.last.x, p.z - car.last.z)
    mark.rotation.y = angle
    for (const s of [-1, 1]) {
      mark.position.set(
        (p.x + car.last.x) / 2 + s * 0.804 * Math.cos(angle),
        0.024,
        (p.z + car.last.z) / 2 - s * 0.804 * Math.sin(angle),
      )
      mark.updateMatrix()
      marks.setMatrixAt(cursor, mark.matrix)
      snow[cursor] = climate.accumulated
      cursor = (cursor + 1) % 480
      marks.count = Math.min(480, marks.count + 1)
    }
    marks.instanceMatrix.needsUpdate = true
    car.last.copy(p)
  }
  function blocks(x: number, z: number) {
    return cars.some(({ root, half, width }) => {
      const dx = x - root.position.x,
        dz = z - root.position.z,
        s = Math.sin(root.rotation.y),
        c = Math.cos(root.rotation.y)
      return Math.abs(dx * s + dz * c) < half + 0.3 && Math.abs(dx * c - dz * s) < width + 0.3
    })
  }
  function stop() {
    for (const car of cars) car.sound.stop()
    lamp.intensity = 0
  }
  let lastSnow = 0
  function update(
    dt: number,
    camera: T.PerspectiveCamera,
    people: T.Group,
    enabled: boolean,
    seconds?: number,
  ) {
    if (!enabled) {
      stop()
      return false
    }
    const run = seconds !== undefined && bus ? schedule(seconds) : undefined
    scheduledExit = run?.exitAt ?? Infinity
    if (run && seconds !== undefined) {
      dwell = run.dwell
      arrival = run.arrival
      service?.animate(dwell)
      if (arrival > 0) service?.slide(arrival)
      exitDue = riding && seconds >= exitAt
    }
    let nearest = 45,
      changed = false
    for (const car of cars) {
      const { root } = car,
        p = root.position,
        s = Math.sin(root.rotation.y),
        c = Math.cos(root.rotation.y)
      const coach = root === bus?.root
      let target: number, travel: number
      if (run && seconds !== undefined) {
        const previous = car.d
        const d = car.dir > 0 ? seconds * car.limit : station - run.distance + (coach ? 0 : 16)
        car.d = T.MathUtils.euclideanModulo(d, length)
        target = car.speed = car.dir > 0 ? car.limit : run.speed
        travel = Math.abs(car.d - previous)
        place(car)
        if (travel > 2) {
          car.last.copy(p)
          travel = 0
        }
      } else {
        let gap = 30
        if (coach && dwell < 9.6) {
          const remaining = car.d - station
          if (remaining < 0.001) {
            dwell += dt
            service?.animate(dwell)
            gap = 0
          } else gap = Math.min(gap, remaining)
        }
        if (coach && dwell >= 9.6 && (riding || arrival > 0)) {
          const remaining = car.d - destination
          if (remaining < 0.001) {
            arrival = riding ? Math.min(1, arrival + dt) : Math.max(7, arrival) + dt
            service?.slide(arrival)
            if (arrival >= 9.6) arrival = 0
            gap = 0
          } else gap = Math.min(gap, remaining)
        }
        for (const other of cars) {
          if (other === car || other.dir !== car.dir) continue
          const ahead = (other.d - car.d) * car.dir
          if (ahead > 0) gap = Math.min(gap, ahead - car.half - other.half - 1.6)
        }
        function yieldTo(point: T.Vector3) {
          const dx = point.x - p.x,
            dz = point.z - p.z,
            forward = dx * s + dz * c
          const lateral = Math.abs(dx * c - dz * s)
          if (forward > 0 && lateral < car.width + (forward > car.half + 0.3 ? 0.59 : 0.3))
            gap = Math.min(gap, forward - car.half - 0.93)
        }
        if (!riding) yieldTo(camera.position)
        for (const person of people.children) yieldTo(person.position)
        target = Math.min(car.limit, Math.sqrt(8 * Math.max(0, gap)))
        car.speed = T.MathUtils.clamp(
          target,
          Math.max(0, car.speed - 5 * dt),
          car.speed + 2.35 * dt,
        )
        travel = Math.min(car.speed * dt, Math.max(0, gap))
        if (travel === 0) car.speed = 0
        car.d += travel * car.dir
        if (car.d < 0 || car.d > length) {
          if (coach) {
            dwell = 0
            service?.animate(0)
          }
          car.d = car.dir > 0 ? 0 : length
          place(car)
          car.last.copy(p)
        } else place(car)
      }
      for (const wheel of car.wheels) wheel.rotation.x += travel / (coach ? 0.45 : 0.346)
      car.tail.color.setHex(target < car.limit ? 0xff2411 : 0x95100a)
      const dx = p.x - camera.position.x,
        dz = p.z - camera.position.z,
        dist = Math.hypot(dx, dz)
      changed ||= root.visible || dist < (software && !run ? 42 : 80)
      root.visible = dist < (software && !run ? 42 : 80)
      if (!software) track(car)
      if (dist < nearest) {
        nearest = dist
        lamp.position.set(p.x + s * (car.half + 0.06), 0.83, p.z + c * (car.half + 0.06))
        lamp.target.position.set(p.x + s * 9, 0, p.z + c * 9)
      }
      const yaw = camera.rotation.y
      car.sound.update(
        dist,
        car.speed,
        (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, dist),
      )
    }
    lamp.intensity = nearest < 45 ? 65 * (1 - climate.day.value) : 0
    if (climate.accumulated - lastSnow > 1) {
      lastSnow = climate.accumulated
      for (let j = 0; j < marks.count; j++)
        if (lastSnow - snow[j] > 24) marks.instanceMatrix.array[j * 16 + 13] = -10
      marks.instanceMatrix.needsUpdate = true
    }
    return changed
  }
  return {
    group,
    busPosition: bus?.root.position,
    blocks,
    update,
    stop,
    board,
    leave,
    rideView,
    prompt,
    get exitDue() {
      return exitDue
    },
    get riding() {
      return riding
    },
  }
}
