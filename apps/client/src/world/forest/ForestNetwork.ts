import { rigMotion } from './RigMotion'
import { spatialSound } from '../../systems/MovementAudio'
import * as T from 'three'
import { remotePlayers } from '../../core/Nearby'
import {
  profile,
  forestSync,
  harvest,
  type AnimalPoint,
  type ForestSnapshot,
  type VehicleCommand,
  type Pose,
} from '../../stores/profile'
import type { Hunt } from '../../systems/Hunt'
import type { Ground } from './Impacts'

// Spawn order within each species is deterministic, unlike Three.js object IDs.
export function forestNetwork(
  scene: T.Scene,
  ground: Ground,
  hunt: Hunt,
  dressed: Set<T.Object3D>,
  onDeath: (o: T.Object3D) => void,
  tell: (message: string) => void,
  syncFires: (points: { x: number; z: number }[]) => void,
  remoteShot: (ctx: AudioContext, output: AudioNode) => void,
) {
  const ids = new Map<T.Object3D, string>()
  const counts = new Map<string, number>()
  for (const o of scene.children) {
    if (
      ![
        'Hare',
        'Squirrel',
        'Grouse',
        'Crow',
        'Partridge',
        'Лиса',
        'Лось',
        'Кабан',
        'Wolf',
        'Медведь',
        'Forest stag',
      ].includes(o.name)
    )
      continue
    const n = counts.get(o.name) ?? 0
    ids.set(o, o.name + ':' + n)
    counts.set(o.name, n + 1)
  }
  const { group: players, draw, silence } = remotePlayers(scene, ground)
  const goal = new T.Vector3()
  let expired = false
  let received = 0,
    retry = 0
  let active = false,
    epoch = '',
    version = 0,
    last = -Infinity,
    busy = false,
    picking = false
  let call: { x: number; z: number; bearing: number } | undefined
  const motion = rigMotion()
  let heard: number | undefined
  let serial = 0
  const shots: number[] = []
  const fires: { x: number; z: number }[] = []
  let command: VehicleCommand | undefined
  let snapshot: ForestSnapshot | undefined
  const kills = new Map<string, ForestSnapshot['kills'][number]>()
  const poses = new Map<string, Pose>()
  function reset(online: boolean) {
    retry = 0
    expired = false
    active = online
    command = undefined
    call = undefined
    shots.length = fires.length = 0
    motion.reset()
    heard = undefined
    version++
    last = -Infinity
    epoch = ''
    busy = false
    picking = false
    snapshot = undefined
    silence()
    players.visible = false
    kills.clear()
    poses.clear()
    for (const o of ids.keys()) delete o.userData.taken
  }
  function update(
    camera: T.PerspectiveCamera,
    dt: number,
    sheltered: boolean,
    bike: T.Group,
    sled: T.Group,
    speed: number,
  ) {
    if (!active || document.hidden) return
    const p = camera.position
    const now = performance.now()
    if (now - received > 2500) {
      snapshot = undefined
      poses.clear()
    }
    const publish = !busy && now - last > (snapshot?.vehicle?.driver ? 75 : 165) + retry
    const dead: AnimalPoint[] = [],
      live: Pose[] = []
    for (const [o, id] of ids) {
      const hit = kills.get(id)
      if (hit) {
        o.position.x = hit.x
        o.position.z = hit.z
        if (!o.userData.dead) onDeath(o)
        if (hit.taken) {
          dressed.add(o)
          o.userData.taken = true
          o.visible = false
        }
        continue
      }
      if (o.userData.dead) {
        if (publish && epoch) dead.push({ id, x: o.position.x, z: o.position.z })
        continue
      }
      if (o.name === 'Wolf' || o.name === 'Медведь' || o.name === 'Forest stag') continue
      const pose = poses.get(id)
      if (pose) {
        const blend = 1 - Math.exp(-dt * 9)
        o.position.lerp(goal.set(pose.x, pose.y, pose.z), blend)
        o.rotation.y = pose.yaw
      }
      if (publish && o.visible && !pose) {
        const { x, y, z } = o.position
        live.push({
          id,
          x: +x.toFixed(2),
          y: +y.toFixed(2),
          z: +z.toFixed(2),
          yaw: +o.rotation.y.toFixed(2),
        })
      }
    }
    const neighbors = snapshot?.players ?? []
    draw(
      neighbors,
      p,
      dt,
      camera.rotation.y,
      snapshot?.vehicle ? { state: snapshot.vehicle, bike, sled } : undefined,
    )
    if (!publish) return
    busy = true
    last = now
    const generation = version
    const sentCall = call
    const sentShot = shots[0],
      fire = fires[0]
    const sent = command
    void forestSync({
      vehicle: {
        command: sent,
        x: bike.position.x,
        z: bike.position.z,
        yaw: bike.rotation.y,
        speed,
      },
      call,
      shot: !!sentShot,
      shotId: sentShot,
      fire,
      heard,
      sheltered,
      epoch,
      revision: snapshot?.revision ?? -1,
      x: p.x,
      z: p.z,
      yaw: camera.rotation.y,
      dead: dead.slice(0, 24),
      live: live.slice(0, 36),
    })
      .then((data) => {
        if (generation !== version) return
        received = performance.now()
        retry = 0
        snapshot = data
        if (data.vehicle && Number.isFinite(data.now)) motion.push(data.vehicle, data.now, received)
        if (sentShot) shots.shift()
        if (fire) fires.shift()
        if (!fires.length && data.fires) syncFires(data.fires)
        heard = data.heard
        for (const report of data.reports ?? [])
          spatialSound(report.x - p.x, report.z - p.z, camera.rotation.y, remoteShot)
        if (sent === command) command = undefined
        if (data.vehicle?.error) tell(data.vehicle.error)
        if (call === sentCall) call = undefined
        epoch = data.epoch
        for (const hit of data.kills) kills.set(hit.id, hit)
        poses.clear()
        for (const pose of data.poses) poses.set(pose.id, pose)
        profile.network = 'В лесу рядом · ' + data.players.length
      })
      .catch((e) => {
        if (generation !== version) return
        retry = Math.min(3500, 250 + retry * 2)
        if (e.message === '410') expired = true
        profile.network =
          e.message === '410' ? 'Охота завершена. Войди в лес заново' : 'Нет связи с лесом'
      })
      .finally(() => {
        if (generation === version) busy = false
      })
  }
  function collect(o: T.Object3D) {
    if (!active) return false
    if (picking) return true
    const id = ids.get(o)
    if (!id || !kills.has(id)) {
      tell('Ждём подтверждения добычи от сервера')
      last = -Infinity
      return true
    }
    const generation = version
    picking = true
    void harvest(epoch, id, (pelt) => hunt.collect(pelt ? 'pelt' : 'meat'))
      .then(() => {
        if (version !== generation) return
        dressed.add(o)
        tell('Добыча в рюкзаке · Продай в лавке')
      })
      .catch((e) => {
        if (version !== generation) return
        if (e.message === 'busy') return tell('Идёт сохранение. Повтори разделку через секунду')
        if (e.message === '409') {
          dressed.add(o)
          tell('Добычу уже забрали')
        } else
          tell(
            e.message === '412'
              ? 'Обнови профиль перед сбором'
              : 'Добыча не подтверждена. Попробуй ещё раз',
          )
      })
      .finally(() => {
        if (version === generation) {
          picking = false
          last = -Infinity
        }
      })
    return true
  }
  return {
    reset,
    update,
    pose() {
      const now = performance.now()
      return snapshot?.vehicle?.driver
        ? motion.sample(now, snapshot.now + now - received)
        : undefined
    },
    fire(point: { x: number; z: number }) {
      if (active) {
        fires.push(point)
        last = -Infinity
      }
    },
    get expired() {
      return expired
    },
    get vehicle() {
      return snapshot?.vehicle
    },
    get online() {
      return active
    },
    get pending() {
      return !!command
    },
    command(value: VehicleCommand) {
      command = value
      last = -Infinity
    },
    collect,
    get battle() {
      return active ? (snapshot?.battle ?? null) : undefined
    },
    get calling() {
      return !!call
    },
    summon(x: number, z: number, bearing: number) {
      if (call || snapshot?.battle?.stag || kills.has('Forest stag:0')) return false
      call = { x, z, bearing }
      last = -Infinity
      return true
    },
    shot() {
      if (active) shots.push(++serial)
      last = -Infinity
    },
  }
}
