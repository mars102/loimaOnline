import { shelter, blocksShelter } from './Shelter'
import { makeSled } from '../../entities/Sled'
import { forestNetwork } from './ForestNetwork'
import { profile } from '../../stores/profile'
import { encounters, atHut } from './Encounters'
import { herd } from './Herd'
import { Survival } from '../../systems/Survival'
import { climate } from '../Weather'
import { lake, lakeX, lakeZ, lakeDistance } from './Lake'
import { windowPool } from '../cabin/WindowLight'
import { snowSpray } from './SnowSpray'
import { flutter } from '../../systems/ForestAudio'
import { outdoorLighting } from '../Weather'
import { tracks } from '../Tracks'
import { createDen, denDistance } from './Den'
import { touchesBike, vehicleStains } from './VehicleHits'
import { createBranches } from './Branches'
import { forestStartZ, forestLayout } from '@loima/shared'
import { createBear } from './Bear'
import { forestImpacts, type Ground } from './Impacts'
import { createWildlife } from './Wildlife'
import { createPack } from './Pack'
import { createCamp } from './Camp'
import { Hunt, playCall } from '../../systems/Hunt'
import { createRange } from './CanRange'
import { createCabin, doorZ } from '../cabin/cabin'
import { winter, type ForestTree } from './winter'
import * as T from 'three'

import { snowBike } from '../../entities/SnowDog'
import { trail, isCabinExit } from '@loima/shared'
export function createForest(software: boolean, voiceUrl: string, hunt = new Hunt()) {
  const scene = new T.Scene(),
    bike = snowBike()
  scene.background = new T.Color(0xd4e1ed)
  scene.fog = new T.FogExp2(0xd4e1ed, 0.033)
  const sun = new T.DirectionalLight(0xffefd7, 1.45)
  sun.position.set(-5, 9, -3)
  const sky = new T.HemisphereLight(0xe4efff, 0x9aaabe, 1.65)
  const { root: sled, hitch } = makeSled()
  scene.add(bike, sled, sun, sky)
  const snow = new T.Mesh(
    new T.PlaneGeometry(260, 260 + forestStartZ),
    new T.MeshStandardMaterial({ color: 0xc2d4eb }),
  )
  snow.rotation.x = -Math.PI / 2
  snow.position.z = forestStartZ / 2
  scene.add(snow)
  shelter(scene)
  const { trees, random } = forestLayout()
  let ground: Ground = () => 0
  let snowfall: ((p: T.Vector3, dt: number) => void) | undefined
  if (!software) {
    scene.remove(snow)
    sun.intensity = 0.48
    sun.color.set(0xe4eeff)
    sky.intensity = 0.94
    const snowfield = winter(scene, bike, trees, trail, random)
    snowfall = snowfield.update
    ground = snowfield.ground
  } else {
    function layer(geometry: T.BufferGeometry, color: number, level: number) {
      const material = new T.MeshLambertMaterial({ color })
      for (const { x, z, size } of trees) {
        const tree = new T.Mesh(geometry, material)
        tree.position.set(x, level * size, z)
        tree.scale.setScalar(size)
        scene.add(tree)
      }
    }
    layer(new T.CylinderGeometry(0.11, 0.2, 3, 6), 0x55453e, 1.5)
    for (let i = 0; i < 3; i++) {
      const radius = 1.5 - i * 0.29
      layer(new T.ConeGeometry(radius, 3, 8), 0x25453e, 2.6 + i * 1.35)
      layer(new T.ConeGeometry(radius * 0.92, 2.83, 8), 0xe2edfc, 2.96 + i * 1.35)
    }
    // Twin packed tracks through the clearing.
    for (const side of [-1, 1]) {
      const path = []
      for (let z = -96; z <= 96 + forestStartZ; z++)
        path.push(new T.Vector3(trail(z) + side * 0.34, -0.147, z))
      scene.add(
        new T.Mesh(
          new T.TubeGeometry(new T.CatmullRomCurve3(path), 192 + forestStartZ, 0.18, 8),
          new T.MeshBasicMaterial({ color: 0xb1c7df }),
        ),
      )
    }
  }
  const doorX = trail(doorZ),
    cabin = createCabin(scene, doorX, voiceUrl)
  const lightSnow = software ? null : windowPool(scene, doorX - 1.92, doorZ, ground)
  const range = createRange(scene, doorX - 11, doorZ - 2, (x, z) => free(x, z, 0.48))
  const hut = new T.Box3(
    new T.Vector3(doorX - 3.5, 0, doorZ - 4.6),
    new T.Vector3(doorX + 2.2, 3, doorZ),
  )
  const rack = new T.Box3(
    new T.Vector3(doorX - 13.5, 0, doorZ - 9.85),
    new T.Vector3(doorX - 8.5, 2.7, doorZ - 9.64),
  )
  const stains = vehicleStains(bike)
  const spray = software ? null : snowSpray(scene, bike, ground)
  const prints = software ? null : tracks(scene, ground)
  const lightForest = outdoorLighting(scene, sun, sky, true)
  const impacts = forestImpacts(scene, ground, software)
  // Trees are stationary. Only inspect cells overlapping the moving object's footprint.
  const cells = new Map<number, ForestTree[]>()
  for (const tree of trees) {
    const key = Math.floor(tree.x / 5) * 1024 + Math.floor(tree.z / 5)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key)!.push(tree)
  }
  function trunkAt(x: number, z: number, r: number) {
    for (let i = Math.floor((x - r) / 5); i <= Math.floor((x + r) / 5); i++)
      for (let j = Math.floor((z - r) / 5); j <= Math.floor((z + r) / 5); j++) {
        const cell = cells.get(i * 1024 + j)
        if (cell)
          for (const tree of cell) if ((tree.x - x) ** 2 + (tree.z - z) ** 2 < r * r) return true
      }
    return false
  }
  const den = createDen(scene, ground, impacts.blood, free)
  const branches = createBranches(scene, trees, impacts.shed)
  const bear = createBear(scene, ground, impacts.blood)
  const wildlife = createWildlife(scene, trees, ground, impacts.snow, flutter, !software)
  const pack = createPack(scene, doorX, free, cabin.openDoor, impacts.blood, ground)
  const camp = createCamp(scene, bike, doorX, trees, free)
  function obstructed(caster: T.Raycaster, distance: number) {
    const ray = caster.ray,
      point = new T.Vector3()
    let nearest = distance,
      object: T.Object3D | undefined
    let trunk: ForestTree | undefined
    const moving: T.Object3D[] = [
      bike,
      ...gameAnimals.targets,
      ...pack.targets,
      ...wildlife.targets,
    ]
    if (den.target) moving.push(den.target)
    for (const obj of moving) obj.updateMatrixWorld(true)
    const hit = caster
      .intersectObjects(moving, true)
      .find((h) => !h.object.parent?.userData.effect && h.object.visible)
    if (hit && hit.distance < nearest) {
      nearest = hit.distance
      object = hit.object
    }
    function check(v: T.Vector3 | null, tree?: ForestTree) {
      if (!v) return
      const d = v.distanceTo(ray.origin)
      if (d < nearest) {
        nearest = d
        trunk = tree
        object = undefined
      }
    }
    for (const box of [hut, rack]) check(ray.intersectBox(box, point))
    for (const { branch, tree } of wildlife.branches) {
      branch.updateMatrixWorld(true)
      const branchHit = caster.intersectObject(branch, true).find((h) => h.object.visible)
      if (branchHit) check(branchHit.point, tree)
    }
    const { x, z } = ray.direction
    for (const tree of trees) {
      const dx = tree.x - ray.origin.x,
        dz = tree.z - ray.origin.z
      const t = (dx * x + dz * z) / (x * x + z * z)
      if (!Number.isFinite(t) || t <= 0 || t - tree.size >= nearest) continue
      const height = ray.origin.y + ray.direction.y * t
      const r = tree.size * (0.21 - 0.145 * T.MathUtils.clamp(height / (12 * tree.size), 0, 1))
      const perpendicular = (dx - x * t) ** 2 + (dz - z * t) ** 2
      if (perpendicular > r * r) continue
      const front = t - Math.sqrt((r * r - perpendicular) / (x * x + z * z))
      if (front > 0 && ray.at(front, point).y <= tree.size * (software ? 3 : 12)) check(point, tree)
    }
    if (ray.direction.y < 0) {
      let height = 0
      for (let i = 0; i < 4; i++) {
        ray.at((height - ray.origin.y) / ray.direction.y, point)
        height = ground(point.x, point.z)
      }
      check(point)
    }
    gameAnimals.shot(ray.origin)
    wildlife.shot(ray.origin, trunk)
    if (trunk) impacts.snow(trunk, ray.at(nearest, point).y)
    if (nearest >= distance) return false
    if (object) {
      ray.at(nearest, point)
      if (den.hit(object, point, ray.direction)) return true
      if (gameAnimals.hit(object) || wildlife.hit(object, ray.direction))
        impacts.blood(point, ray.direction)
      else if (!pack.hit(object, point, ray.direction)) camp.hitBike(point)
    } else if (nearest < 110) camp.mark(ray.at(nearest - 0.03, point))
    return true
  }
  function callStag() {
    const bearing = Math.random() * Math.PI * 2
    for (let i = 0; i < 36; i++) {
      const a = bearing + (i * Math.PI) / 18
      const x = doorX + 6.6 * Math.cos(a),
        z = doorZ + 6.6 * Math.sin(a)
      if (free(x, z, 0.8) && free(x + 2.7 * Math.cos(a), z + 2.7 * Math.sin(a), 0.8))
        return network.battle === undefined ? range.summon(x, z, a) : network.summon(x, z, a)
    }
    return false
  }
  let firstVehicle = true
  let holdingAxe = false
  let passenger = false,
    attached = false,
    lastAngle = 0
  function placeSled() {
    hitch.visible = attached
    if (attached) {
      sled.position.set(0, 0, 2.65).applyQuaternion(bike.quaternion).add(bike.position)
      sled.rotation.y = bike.rotation.y
    }
    sled.position.y = ground(sled.position.x, sled.position.z)
  }
  function options(p: T.Vector3) {
    const v = network.vehicle
    const close =
      !passenger &&
      !riding &&
      !inside &&
      !pack.active &&
      !den.active &&
      !camp.broken &&
      !network.pending &&
      (!network.online || !!v) &&
      Math.abs(v?.speed ?? speed) < 0.7 &&
      !v?.passenger &&
      Math.hypot(p.x - sled.position.x, p.z - sled.position.z) < 2.9
    return {
      canSit: close && attached,
      hitch:
        close &&
        bike.position.distanceTo(sled.position) < 4 &&
        Math.hypot(p.x - bike.position.x, p.z - bike.position.z) < 3.6
          ? attached
            ? 'Отцепить сани'
            : 'Прицепить сани'
          : '',
    }
  }
  function tow(p: T.Vector3, board: boolean) {
    const o = options(p)
    if (board ? !o.canSit : !o.hitch) return
    if (network.online) network.command(board ? 'sit' : attached ? 'detach' : 'attach')
    else if (board) {
      passenger = true
      lastAngle = sled.rotation.y
    } else {
      attached = !attached
      placeSled()
    }
  }
  let riding = false,
    speed = 0,
    inside = false
  let reply = ''
  function huntAction() {
    if (inside) {
      if (hunt.requested && hunt.inventory === 'bottle' && hunt.trade()) {
        reply = 'Держи манок! Выйди и позови оленя.'
      } else reply = hunt.ask()
      return
    }
    if (!den.active && !pack.active && !riding && hunt.inventory === 'call' && callStag())
      playCall()
  }
  const events = encounters(scene, ground)
  const flask = bike.children.filter((o) => o.name === 'Термос' || o.name === 'Крышка термоса')
  const pond = lake(scene)
  const cup = new T.Group(),
    grip = new T.Group()
  scene.add(cup)
  cup.add(grip)
  const steel = new T.MeshStandardMaterial({ color: 0xb4bdc4, metalness: 0.4, roughness: 0.36 })
  const glove = new T.MeshStandardMaterial({ color: 0x24252a })
  const mug = new T.Mesh(new T.CylinderGeometry(0.047, 0.042, 0.105, 18), steel)
  const tea = new T.Mesh(
    new T.CylinderGeometry(0.044, 0.044, 0.004, 18),
    new T.MeshBasicMaterial({ color: 0x7d3510 }),
  )
  tea.position.y = 0.052
  grip.add(mug, tea)
  const knit = new T.SphereGeometry(1, 10, 8)
  for (let i = 0; i < 4; i++) {
    const finger = new T.Mesh(knit, glove)
    finger.scale.set(0.038, 0.011, 0.014)
    finger.position.set(0.03, -0.034 + i * 0.019, 0.035)
    grip.add(finger)
  }
  const palm = new T.Mesh(knit, glove)
  palm.position.set(0.073, -0.02, 0.002)
  palm.scale.set(0.038, 0.056, 0.052)
  grip.add(palm)
  const sleeve = new T.Mesh(
    new T.CylinderGeometry(0.055, 0.078, 0.26, 12),
    new T.MeshStandardMaterial({ color: 0x454939 }),
  )
  sleeve.position.set(0.134, -0.103, 0.064)
  sleeve.rotation.set(-0.6, 0, 0.62)
  grip.add(sleeve)
  let sip = 0
  cup.visible = false
  let plunge = 0,
    exhausted = false
  const waterEntry = new T.Vector3()
  let life = new Survival(),
    teaTaken = false,
    elapsed = 0
  const dressed = new Set<T.Object3D>()
  const gameAnimals = herd(scene, ground, free)
  const network = forestNetwork(
    scene,
    ground,
    hunt,
    dressed,
    (o) => {
      if (o.name === 'Wolf') pack.fallen(o)
      else if (o.name === 'Медведь') den.fallen()
      else if (o.name === 'Forest stag') range.fallen()
      else if (!gameAnimals.hit(o)) wildlife.hit(o, new T.Vector3())
    },
    (message) => life.tell(message),
    camp.sync,
    range.remoteShot,
  )
  const parked = new T.Vector3()
  function stop() {
    network.reset(false)
    events.reset()
    hunt.returnToVillage()
    reply = ''
    sky.intensity = software ? 1.65 : 0.94
    spray?.reset()
    prints?.reset()
    den.reset()
    bear.reset()
    branches.reset()
    stains.reset()
    impacts.reset()
    wildlife.reset()
    pack.reset()
    holdingAxe = false
    camp.reset()
    range.reset()
    cabin.stop()
    inside = false
  }
  function free(x: number, z: number, r: number) {
    if (blocksShelter(x, z, r)) return false
    if (atHut(x, z, r)) return false
    if (r > 1 && denDistance(x, z) < 4) return false
    if (range.blocked(x, z, r) || (r > 1 && range.close(new T.Vector3(x, 0, z)) && x < doorX - 7))
      return false
    const margin = r > 1 ? 3 : r
    if (
      x > doorX - 3.5 - margin &&
      x < doorX + 2.2 + margin &&
      z > doorZ - 4.6 - margin &&
      z < doorZ + margin
    )
      return false
    if (Math.abs(x - doorX + 2.38) < 1 + r && Math.abs(z - doorZ - 0.44) < 0.38 + r) return false
    return Math.abs(x) < 94 && z > -94 && z < 94 + forestStartZ && !trunkAt(x, z, r)
  }
  function reset(camera: T.PerspectiveCamera) {
    events.reset()
    sip = 0
    cup.visible = false
    plunge = 0
    exhausted = false
    gameAnimals.reset()
    pond.reset()
    life = new Survival()
    teaTaken = false
    flask.forEach((o) => (o.visible = true))
    elapsed = 0
    dressed.clear()
    firstVehicle = true
    network.reset(profile.visible && !!profile.name)
    sky.intensity = software ? 1.65 : 0.94
    spray?.reset()
    prints?.reset()
    den.reset()
    bear.reset()
    branches.reset()
    stains.reset()
    impacts.reset()
    wildlife.reset()
    pack.reset()
    holdingAxe = false
    camp.reset()
    range.reset()
    riding = false
    speed = 0
    bike.position.set(0, 0, forestStartZ)
    bike.rotation.y = 0
    passenger = attached = false
    sled.position.set(0, 0, forestStartZ + 2.65)
    sled.rotation.y = lastAngle = 0
    placeSled()
    camera.position.set(1.35, 1.69, forestStartZ + 2.35)
  }
  function stopDriving() {
    if (riding && network.online) network.command('leave')
    riding = false
  }
  function dismount(p: T.Vector3, yaw: number) {
    const b = bike.position
    for (let i = 0; i < 16; i++) {
      const angle = yaw + (i * Math.PI) / 8
      const x = b.x + 1.95 * Math.cos(angle),
        z = b.z - 1.95 * Math.sin(angle)
      if (!free(x, z, 0.44)) continue
      p.set(x, 1.69, z)
      stopDriving()
      speed = 0
      return true
    }
    return false
  }
  function update(
    camera: T.PerspectiveCamera,
    yaw: number,
    pitch: number,
    f: number,
    r: number,
    dt: number,
    action: boolean,
    sprint = false,
  ) {
    const p = camera.position,
      b = bike.position
    if (network.expired) {
      if (inside) cabin.stop()
      inside = false
      reset(camera)
      yaw = 0.52
      pitch = -0.39
      action = false
      life.tell('Лес обновлён')
    }
    network.update(
      camera,
      dt,
      inside || pack.rescuing || pack.speaking || den.active,
      bike,
      sled,
      speed,
    )
    const v = network.vehicle
    if (network.online) {
      if (v) {
        if (firstVehicle) {
          firstVehicle = false
          // Only orient the untouched spawn view if the ride is already gone.
          if (
            Math.hypot(v.x, v.z - forestStartZ) > 8 &&
            Math.abs(yaw - 0.52) < 0.01 &&
            Math.abs(pitch + 0.39) < 0.01 &&
            Math.hypot(p.x - 1.35, p.z - forestStartZ - 2.35) < 0.2
          ) {
            yaw = Math.atan2(p.x + 4.4, p.z - forestStartZ)
            pitch = 0.04
          }
        }
        attached = v.attached
        const target = v.seat === 'drive' ? v : (network.pose() ?? v)
        if (
          v.seat !== 'drive' ||
          !riding ||
          Math.hypot(b.x - v.x, b.z - v.z) > Math.max(7, Math.abs(speed) * 1.1)
        ) {
          const blend =
            (!riding && v.seat === 'drive') || Math.hypot(b.x - target.x, b.z - target.z) > 7
              ? 1
              : 1 - Math.exp(-16 * dt)
          b.x += (target.x - b.x) * blend
          b.z += (target.z - b.z) * blend
          const turn = target.yaw - bike.rotation.y
          bike.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
        }
        if (!attached) {
          sled.position.set(v.sx, 0, v.sz)
          sled.rotation.y = v.angle
        }
      }
      if (riding && v?.seat !== 'drive') {
        dismount(p, yaw)
        stopDriving()
        speed = 0
      }
      if (passenger && v?.seat !== 'sit') {
        passenger = false
        p.y = 1.69
      }
      if (!network.pending && v?.seat && !riding && !passenger) {
        riding = v.seat === 'drive'
        passenger = !riding
        yaw = lastAngle = bike.rotation.y
        pitch = -0.036
        action = false
      }
    }
    placeSled()
    if (passenger || riding) {
      if (range.mode === 'hands') range.pocket()
      holdingAxe = false
    }
    if (passenger) {
      cup.visible = false
      snowfall?.(p, dt)
      wildlife.update(p, dt)
      gameAnimals.update(p, dt, true, (obj) => prints?.move(obj.id, obj.position, 'paw'))
      spray?.update(dt, v?.speed ?? 0)
      yaw += sled.rotation.y - lastAngle
      lastAngle = sled.rotation.y
      p.set(0, 1.3, 0.13).applyQuaternion(sled.quaternion).add(sled.position)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      if (action && !network.pending) {
        for (const side of [1, -1]) {
          const exit = new T.Vector3(side * 1.35, 1.69, 0)
            .applyQuaternion(sled.quaternion)
            .add(sled.position)
          if (!free(exit.x, exit.z, 0.44)) continue
          if (network.online) network.command('leave')
          passenger = false
          p.copy(exit)
          break
        }
      }
      lightForest(camera)
      return {
        yaw,
        pitch,
        riding: passenger,
        near: true,
        label: 'E · Выйти из саней',
        hint: 'Пассажир · Осматривайся мышью или свайпом',
      }
    }
    range.observe(network.battle?.stag ?? (network.battle === undefined ? undefined : null))
    elapsed += dt
    sip = Math.max(0, sip - dt)
    cup.visible = sip > 0 && !inside && !plunge && !riding && !den.active && !pack.active
    if (cup.visible) {
      cup.position.copy(camera.position)
      cup.quaternion.copy(camera.quaternion)
      const t = Math.sin((sip * Math.PI) / 1.65)
      grip.position.set(0.19 - 0.143 * t, -0.42 + 0.335 * t, -0.36 + 0.19 * t)
      grip.rotation.x = 0.58 * t
    }
    if (plunge > 0) {
      plunge = Math.max(0, plunge - dt)
      const t = 1 - plunge / 1.9
      p.lerpVectors(waterEntry, new T.Vector3(-22, 1.69, -52), T.MathUtils.smoothstep(t, 0.48, 1))
      p.y =
        1.69 - 1.54 * (T.MathUtils.smoothstep(t, 0, 0.24) - T.MathUtils.smoothstep(t, 0.5, 0.92))
      camera.rotation.set(-0.42, yaw, 0.26 * Math.sin(t * 6.28), 'YXZ')
      snowfall?.(p, dt)
      return {
        yaw,
        pitch: -0.42,
        near: false,
        riding: false,
        label: null,
        hint: 'Лёд проломился! Выбираешься к берегу…',
      }
    }
    if (life.stamina < 2) exhausted = true
    if (life.stamina > 28) exhausted = false
    const run = sprint && !exhausted && !inside && !riding && !!(f || r) && life.stamina > 2
    const waiting = Math.abs(p.x + 4.4) < 1.15 && Math.abs(p.z - forestStartZ) < 1.65
    const warm = inside || camp.warm(p) || waiting
    if (!inside) {
      const notice = events.step(
        p,
        dt,
        riding,
        !den.active &&
          !pack.active &&
          !bear.blocking() &&
          !camp.broken &&
          lakeDistance(p.x, p.z) > 19,
        warm,
      )
      if (notice) life.tell(notice)
      if (riding && events.stalled) {
        speed = 0
        if (action) {
          events.restart()
          life.tell('Мотор запущен')
        } else
          return {
            yaw,
            pitch,
            riding: true,
            near: true,
            label: 'E · Завести',
            hint: 'Заглох двигатель',
          }
        action = false
      }
    }
    if (
      life.step(dt, warm, run, climate.storm.value) &&
      !pack.active &&
      !den.active &&
      !bear.blocking() &&
      pack.bearStrike()
    ) {
      stopDriving()
      speed = 0
      p.set(doorX, 1.69, doorZ + 3)
      life = new Survival()
      life.tell('Лёха отогрел тебя у будки')
    }
    if (pond.held && (inside || pack.active || den.active)) pond.drop()
    const ice: ReturnType<typeof pond.step> =
      inside || den.active || pack.active ? {} : pond.step(p, dt, action, riding, yaw)
    if (pond.held) {
      if (range.mode === 'hands') range.pocket()
      holdingAxe = false
      action = false
    }
    if (ice.focus) {
      const dx = p.x - ice.focus.x - lakeX,
        dz = p.z - ice.focus.z - lakeZ
      const delta = Math.atan2(dx, dz) - yaw
      yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 11))
      pitch = T.MathUtils.damp(pitch, -Math.atan2(1.63, Math.hypot(dx, dz)) + 0.15, 11, dt)
    }
    if (ice.fall) {
      if (riding) b.set(-20, 0, -52)
      waterEntry.copy(p)
      plunge = 1.9
      stopDriving()
      speed = 0
      life.soak()
      action = false
    }
    if (ice.label || ice.fish || ice.miss || ice.busy) action = false
    if (ice.fish) {
      hunt.collect('fish', ice.fish)
      life.tell(ice.fish + ' в рюкзаке!')
    }
    if (ice.miss) life.tell('Сорвалась! Попробуй ещё')
    if (!inside) {
      impacts.update(dt)
      spray?.update(dt, riding ? speed : 0)
      wildlife.update(p, dt)
      gameAnimals.update(p, dt, riding, (obj) => prints?.move(obj.id, obj.position, 'paw'))
      camp.update(dt)
      const wasRescuing = pack.rescuing || pack.speaking
      pack.update(p, dt, network.battle)
      lightForest(camera)
      cabin.windowLight()
      lightSnow?.()
      if (pack.speaking) sky.intensity = 1.86
      if (wasRescuing && !pack.rescuing && !pack.speaking) p.y = 1.69
      if (pack.rescuing || pack.speaking) {
        holdingAxe = false
        camp.pose(camera, false)
        if (range.mode === 'hands') range.pocket()
        p.copy(pack.rescueView)
        yaw = Math.atan2(p.x - doorX, p.z - doorZ - (pack.speaking ? 1.65 : 1))
        pitch = pack.speaking ? -0.11 : -0.17
        camera.rotation.set(pitch, yaw, 0, 'YXZ')
        return { yaw, pitch, near: false, label: null, hint: pack.hint(p, yaw) }
      }
    }
    if (bear.falling) {
      snowfall?.(p, dt)
      return bear.fall(camera, dt)
    }
    if (!inside && (bear.dragging || (action && bear.nearby(p)))) {
      snowfall?.(p, dt)
      return bear.drag(camera, dt, yaw, pitch)
    }
    if (!inside) {
      const inFight = den.active
      if (inFight && action && holdingAxe) camp.swing()
      den.update(p, dt, !riding && !pack.active && !range.stag, action, holdingAxe, () => {
        if (!pack.bearStrike()) return false
        p.set(doorX, 1.69, doorZ + 2.6)
        yaw = 0
        pitch = -0.1
        return true
      })
      if (den.falling) {
        snowfall?.(p, dt)
        camera.rotation.set(-0.21, 0, 0.09, 'YXZ')
        return {
          yaw: 0,
          pitch: -0.21,
          near: false,
          label: null,
          hint: 'Снег провалился! Из берлоги лезет медведь',
        }
      }
      if (inFight || den.active) action = false
    }
    range.updateVisibility(p)
    const distance = Math.hypot(p.x - doorX, p.z - doorZ)
    if (action && !inside && !riding && range.canTake(p)) {
      holdingAxe = false
      range.take()
      action = false
    }
    const bikeNear = !bear.blocking() && Math.hypot(p.x - b.x, p.z - b.z) < 3.3
    const carcass =
      !inside && !riding && !den.active && !pack.active && !bikeNear && distance > 2.2
        ? scene.children.find(
            (o) =>
              o.visible &&
              (o.userData.dead ||
                (o.name === 'Forest stag' && range.summoned && !range.stag) ||
                (o.name === 'Медведь' && !den.enemyHp)) &&
              !dressed.has(o) &&
              o.position.distanceToSquared(p) < 8,
          )
        : undefined
    if (action && carcass) {
      if (!network.collect(carcass)) {
        dressed.add(carcass)
        hunt.collect(['Crow', 'Grouse', 'Partridge'].includes(carcass.name) ? 'meat' : 'pelt')
        life.tell('Добыча в рюкзаке · Продай в лавке')
      }
      action = false
    }
    const canGather =
      !plunge &&
      !inside &&
      !riding &&
      !pack.active &&
      distance >= 2.2 &&
      (!bikeNear || camp.broken || !camp.axe)
    const canChop = canGather && (!camp.axe || holdingAxe)
    if (action && canChop && camp.interact(p)) {
      if (range.mode === 'hands') range.pocket()
      holdingAxe = true
      action = false
    }
    if (inside) {
      const step = (dt * 2) / Math.max(1, Math.hypot(f, r))
      const x = T.MathUtils.clamp(p.x + step * (Math.cos(yaw) * r - Math.sin(yaw) * f), -2.46, 2.46)
      const z = T.MathUtils.clamp(p.z - step * (Math.cos(yaw) * f + Math.sin(yaw) * r), -1.76, 2.94)
      const clear = (x: number, z: number) =>
        (Math.abs(x) > 1.21 || z > 0.85) &&
        Math.hypot(x - 1.43, z + 1.16) > 0.84 &&
        Math.hypot(x + 1.68, z + 1.47) > 0.7
      if (clear(x, p.z)) p.x = x
      if (clear(p.x, z)) p.z = z
      if (isCabinExit(p.x, p.z)) action = true
    }
    if (action && inside) {
      cabin.stop()
      inside = false
      p.copy(parked)
      yaw = Math.PI
      pitch = -0.16
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      return { yaw, pitch, near: true, label: 'E · Войти', hint: 'Будка · Тир слева за елями' }
    } else if (action && !pack.active && !riding && distance < 2.2 && p.z > doorZ) {
      if (range.mode === 'hands') range.pocket()
      reply = ''
      holdingAxe = false
      pack.dismiss()
      inside = true
      parked.copy(p)
      p.set(0, 1.42, T.MathUtils.clamp(0.2 + 0.97 / camera.aspect, 1.33, 1.98))
      yaw = 0
      pitch = -0.17
      cabin.start()
    }
    if (inside) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      const narration = cabin.animate(dt)
      return { yaw, pitch, near: true, label: 'E · В лес', hint: reply || narration }
    }
    if (action && riding) {
      if (dismount(p, yaw)) {
        yaw = Math.atan2(p.x - b.x, p.z - b.z)
        pitch = -0.47
        if (distance < 9) {
          yaw = Math.atan2(p.x - doorX, p.z - doorZ)
          pitch = -0.1
        }
      }
    } else if (action && !pack.active && !camp.broken && bikeNear) {
      if (range.mode === 'hands') range.pocket()
      holdingAxe = false
      if (network.online) {
        if (!network.pending) network.command('drive')
      } else riding = true
      yaw = bike.rotation.y
      pitch = -0.036
    }
    if (riding) {
      yaw -= r * dt * (attached ? 1.12 : 1.65)
      if (attached && !free(b.x + 2.65 * Math.sin(yaw), b.z + 2.65 * Math.cos(yaw), 0.75))
        yaw = bike.rotation.y
      bike.rotation.y = yaw
      speed = T.MathUtils.damp(speed, f * (f < 0 ? 4 : 12), 3, dt)
      const x = b.x - Math.sin(yaw) * speed * dt,
        z = b.z - Math.cos(yaw) * speed * dt
      if (
        free(x, z, 1.84) &&
        (!attached || free(x + 2.65 * Math.sin(yaw), z + 2.65 * Math.cos(yaw), 0.75))
      )
        b.set(x, 0, z)
      else speed = 0
      placeSled()
      p.set(b.x - 0.09 * Math.sin(yaw), 1.52, b.z - 0.09 * Math.cos(yaw))
    } else {
      const step = (dt * (run ? 5.4 : 3)) / Math.max(1, Math.hypot(f, r))
      const x = p.x + (Math.cos(yaw) * r - Math.sin(yaw) * f) * step
      const z = p.z - (Math.cos(yaw) * f + Math.sin(yaw) * r) * step
      const enemy = den.target?.position
      const clear = (x: number, z: number) =>
        (!enemy || Math.hypot(enemy.x - x, enemy.z - z) > 2.24) &&
        free(x, z, 0.44) &&
        Math.hypot(x - b.x, z - b.z) > 1.65
      if (clear(x, p.z)) p.x = x
      if (clear(p.x, z)) p.z = z
    }
    if (riding && Math.abs(speed) > 0.1 && dt > 0) {
      const direction = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(
        Math.sign(speed),
      )
      for (const animal of [...gameAnimals.targets, ...wildlife.targets]) {
        if (
          touchesBike(bike, animal, 0.19) &&
          (gameAnimals.hit(animal) || wildlife.hit(animal, direction))
        ) {
          stains.hit(animal)
          impacts.blood(animal.position, direction, true)
        }
      }
      const stag = range.stag
      if (stag && touchesBike(bike, stag, 0.55)) {
        stains.hit(stag)
        range.killStag()
        impacts.blood(stag.position.clone().setY(1), direction, true)
        if (network.battle === undefined) pack.start()
        dismount(p, yaw)
      }
    }
    if (bear.advance(dt, b, riding ? speed : 0, camera, yaw)) {
      stains.hit()
      stopDriving()
      speed = 0
      return bear.fall(camera, 0)
    }
    snowfall?.(p, dt)
    const vibration = riding ? speed * 0.00018 * Math.sin(performance.now() * 0.012) : 0
    const kick = branches.update(p, yaw, riding ? speed : 0, dt)
    camera.rotation.set(
      pitch +
        Math.max(0, 30 - life.warmth) * 0.00065 * Math.sin(elapsed * 18) +
        vibration -
        Math.abs(kick) * 0.6,
      yaw,
      vibration * 0.45 + kick,
      'YXZ',
    )
    pond.pose(camera)
    prints?.move(0, p, riding ? 'sled' : 'boot')
    if (prints)
      for (const obj of wildlife.targets) {
        if (obj.name === 'Hare' || obj.name === 'Squirrel') prints.move(obj.id, obj.position, 'paw')
      }
    const atDoor =
      !pack.active && !riding && Math.hypot(p.x - doorX, p.z - doorZ) < 2.2 && p.z > doorZ
    const gather = canChop ? camp.nearby(p) : ''
    camp.pose(camera, holdingAxe)
    const score = range.tick(camera, dt)
    if (den.active)
      return {
        yaw,
        pitch,
        riding: false,
        near: true,
        label: holdingAxe ? 'E · Удар топором' : 'E · Удар',
        hint: 'Медведь ' + den.enemyHp + ' · ♥ ' + pack.health + ' · Бей вблизи или отступай',
      }
    if (bear.nearby(p))
      return {
        yaw,
        pitch,
        riding: false,
        near: true,
        label: 'E · Оттащить',
        hint: 'Оттащи медвежонка на обочину',
      }
    if (pond.held || ice.label || ice.busy)
      return {
        yaw,
        pitch,
        riding: false,
        near: !!ice.label,
        label: ice.label || null,
        hint: ice.miss
          ? 'Сорвалась! Попробуй ещё'
          : ice.fish
            ? ice.fish + ' в рюкзаке!'
            : ice.hint || life.message,
      }
    if (carcass && !dressed.has(carcass))
      return {
        yaw,
        pitch,
        riding: false,
        near: true,
        label: 'E · Разделать',
        hint: life.message || 'Мясо и шкура',
      }
    const pickup = !riding && range.canTake(p)
    const carrying = range.mode === 'pocket' || range.mode === 'hands'
    const atRange = !riding && range.close(p) && p.x < doorX - 5
    const hint = riding
      ? distance < 7
        ? 'Слезь и подойди к двери'
        : Math.round(Math.abs(speed) * 3.6) + ' км/ч · До будки ' + Math.round(distance) + ' м'
      : atDoor
        ? 'Будка · Тир слева, следы медведя справа'
        : Math.hypot(p.x - doorX, p.z - doorZ) < 9
          ? 'Тир слева за елями'
          : null
    return {
      yaw,
      pitch,
      riding,
      near: pickup || atDoor || !!gather || (!pack.active && !camp.broken && bikeNear),
      label: pickup
        ? range.mode === 'table'
          ? 'E · Взять ружьё'
          : 'E · Подобрать'
        : atDoor
          ? 'E · Войти'
          : gather || null,
      hint:
        life.message ||
        ice.hint ||
        (life.wet ? 'Мокрая одежда · К огню!' : '') ||
        (Math.abs(p.z + 52) < 6 && p.x > -21 ? '← Озеро · 25 м на запад' : '') ||
        den.hint(p) ||
        pack.hint(p, yaw) ||
        (bear.blocking() && !inside && Math.hypot(p.x - b.x, p.z - b.z) < 9
          ? 'Дорога перекрыта · Подойди к медвежонку'
          : '') ||
        camp.message ||
        (!riding && waiting
          ? network.online
            ? 'Под навесом тепло · Телефон для вызова водителя'
            : 'Под навесом тепло'
          : '') ||
        (!riding &&
        network.online &&
        Math.hypot(p.x, p.z - forestStartZ) < 7 &&
        Math.hypot(b.x, b.z - forestStartZ) > 8
          ? 'Мотособака уехала · Открой телефон и попроси забрать у навеса'
          : '') ||
        (bikeNear && camp.broken ? (camp.burning ? 'Мотособака горит' : 'Мотор сломан') : '') ||
        (pickup
          ? range.mode === 'table'
            ? 'Двустволка на столе'
            : 'Ружьё на снегу'
          : atRange
            ? score
            : carrying && !riding && !atDoor
              ? pack.finished
                ? 'Охота завершена'
                : !range.summoned
                  ? hunt.inventory === 'call'
                    ? 'Вызови оленя манком'
                    : 'Спроси про манок в будке'
                  : range.celebrating
                    ? '★ Охотник Лоймы'
                    : 'Ищи оленя вокруг будки'
              : hint),
    }
  }
  return {
    ground,
    options,
    tow,
    get passenger() {
      return passenger
    },
    cameraClear(x: number, z: number, distance: number) {
      return free(x, z, 0.38) && !trunkAt(x, z, Math.min(2.5, 0.4 + distance * 0.78))
    },
    get mount() {
      return passenger ? sled : riding ? bike : undefined
    },
    get firstPerson() {
      return (
        inside ||
        plunge > 0 ||
        sip > 0 ||
        bear.falling ||
        bear.dragging ||
        pack.rescuing ||
        pack.speaking ||
        !!pond.held ||
        holdingAxe ||
        range.mode === 'hands'
      )
    },
    get fishing() {
      return pond.held
    },
    putGear() {
      pond.release()
    },
    get plunging() {
      return plunge > 0
    },
    get life() {
      return life
    },
    canTea(p: T.Vector3) {
      return !inside && !teaTaken && p.distanceTo(bike.position) < 4
    },
    drink() {
      if (!life.tea || sip) return
      life.drink()
      if (!inside && !passenger && !riding && !den.active && !pack.active) {
        sip = 1.65
        holdingAxe = false
        range.pocket()
      }
    },
    takeTea(p: T.Vector3) {
      if (this.canTea(p)) {
        teaTaken = true
        flask.forEach((o) => (o.visible = false))
        life.tea = 3
        life.tell('Термос · 3 порции чая')
      }
    },
    canCook(p: T.Vector3) {
      return !inside && camp.warm(p) && lakeDistance(p.x, p.z) > 18
    },
    cook(p: T.Vector3) {
      if (this.canCook(p) && hunt.cook()) {
        life.feed()
        life.tell('Горячая еда · Сытость +55')
      }
    },
    get health() {
      return pack.health
    },
    eat() {
      if (
        (life.satiety < 100 || pack.health < 100) &&
        !pack.rescuing &&
        !pack.speaking &&
        hunt.eat()
      ) {
        life.feed()
        pack.heal()
      }
    },
    get hasGun() {
      return range.mode === 'hands' || range.mode === 'pocket'
    },
    get rescuing() {
      return pack.rescuing || pack.speaking
    },
    get campfire() {
      return camp.campfire
    },
    get wood() {
      return camp.wood
    },
    get axe() {
      return camp.axe
    },
    get broken() {
      return camp.broken
    },
    get burning() {
      return camp.burning
    },
    get battle() {
      return pack.active || den.active
    },
    build(camera: T.PerspectiveCamera, yaw: number) {
      const built =
        !bear.falling &&
        !inside &&
        !passenger &&
        !riding &&
        lakeDistance(camera.position.x, camera.position.z) > 20 &&
        !pack.active &&
        !den.active &&
        camp.build(camera.position, yaw)
      if (built) network.fire(camp.newest)
      return built
    },
    reload: range.reload,
    get holdingAxe() {
      return holdingAxe
    },
    get canEquip() {
      return (
        !pond.held &&
        !plunge &&
        !bear.falling &&
        !inside &&
        !passenger &&
        !riding &&
        !pack.rescuing &&
        !pack.speaking
      )
    },
    equip(slot: 'gun' | 'axe') {
      if (bear.falling || inside || passenger || riding || pack.rescuing) return
      if (slot === 'axe' && camp.axe) {
        if (range.mode === 'hands') range.pocket()
        holdingAxe = !holdingAxe
      } else if (slot === 'gun' && (range.mode === 'pocket' || range.mode === 'hands')) {
        holdingAxe = false
        range.pocket()
      }
    },
    aim: range.aim,
    huntAction,
    get huntLabel() {
      if (inside) {
        if (hunt.inventory === 'call') return ''
        return hunt.requested && hunt.inventory === 'bottle'
          ? 'F · Отдать «Талку»'
          : 'F · Спросить Лёху про манок'
      }
      return !den.active &&
        !passenger &&
        !riding &&
        hunt.inventory === 'call' &&
        !range.summoned &&
        !network.calling &&
        !pack.active
        ? 'F · Манок'
        : ''
    },
    get summoned() {
      return range.summoned
    },
    get shooting() {
      return range.mode === 'hands'
    },
    get ammo() {
      return range.ammo
    },
    get reloading() {
      return range.reloading
    },
    get carrying() {
      return (
        !pack.rescuing &&
        !pack.speaking &&
        !inside &&
        !passenger &&
        !riding &&
        (range.mode === 'pocket' || range.mode === 'hands')
      )
    },
    get celebrating() {
      return range.celebrating
    },
    get achievement() {
      return range.achievement
    },
    pocket() {
      if (!inside && !passenger && !riding && !pack.rescuing) {
        if (holdingAxe) holdingAxe = false
        else range.pocket()
      }
    },
    drop(camera: T.PerspectiveCamera) {
      if (bear.falling || inside || passenger || riding) return
      const p = camera.position.clone()
      const forward = camera.getWorldDirection(new T.Vector3())
      forward.y = 0
      forward.normalize()
      for (const d of [1.32, 0.82, 0.4]) {
        const next = p.clone().addScaledVector(forward, d)
        if (free(next.x, next.z, 0.56)) {
          p.copy(next)
          break
        }
      }
      const edge = T.MathUtils.smoothstep(Math.abs(p.x - trail(p.z)), 0.68, 2.7)
      const ripple = Math.sin(p.x * 3 + p.z) * Math.cos(p.z * 2.7) + Math.sin(p.z * 0.73 + p.x)
      range.drop(p, software ? 0 : edge * (0.23 + 0.085 * ripple) + 0.04)
    },
    fire(camera: T.PerspectiveCamera) {
      if (!plunge && !inside && !passenger && !riding) {
        const ammo = range.ammo
        range.fire(camera, obstructed, (point, direction) => {
          impacts.blood(point, direction, true)
          if (network.battle === undefined) pack.start()
        })
        if (range.ammo < ammo) {
          network.shot()
          range.scare()
        }
      }
    },
    get engineSpeed() {
      if (passenger && network.vehicle?.driver) return network.vehicle.speed
      return riding && !camp.broken && !events.stalled ? speed : null
    },
    get indoors() {
      return inside
    },
    get scene() {
      return inside ? cabin.room : scene
    },
    reset,
    update,
    stop,
    replay: cabin.start,
  }
}
