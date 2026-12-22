import { localRingtone } from '../systems/Ringtone'
import { spatialSound } from '../systems/MovementAudio'
import * as T from 'three'
import { nearby, profile, type RigState, type Neighbor } from '../stores/profile'
import { hiker } from '../entities/Hiker'
import { walkingHeight } from '../world/village/terrain'

export function avatar(group: T.Group, height = walkingHeight, variant = 0) {
  const model = { body: new T.Group() }
  group.add(model.body)
  const person = hiker(model.body, () => {}, false, variant)
  person.dress(new Set())
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 72
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, transparent: true }))
  label.position.y = 2.14
  model.body.add(label)
  let name = '',
    identity = '',
    received = 0,
    previous: Neighbor | undefined
  const velocity = new T.Vector3(),
    last = new T.Vector3()
  const goal = new T.Vector3()
  return {
    body: model.body,
    update(p: Neighbor, dt: number, seat?: 'drive' | 'sit') {
      if (name !== p.name) {
        name = p.name
        ctx.clearRect(0, 0, 512, 72)
        ctx.font = 'bold 34px Arial'
        const width = Math.min(512, ctx.measureText(name).width + 44)
        ctx.fillStyle = '#102027ee'
        ctx.fillRect(256 - width / 2, 4, width, 64)
        ctx.fillStyle = '#ffe1a3'
        ctx.textAlign = 'center'
        ctx.fillText(name, 256, 48, 474)
        label.scale.set(2.94, 0.415, 1)
        map.needsUpdate = true
      }
      goal.set(p.x, height(p.x, p.z), p.z)
      const now = performance.now()
      const snap =
        identity !== p.id ||
        model.body.position.distanceToSquared(goal) > 36 ||
        now - received > 1200
      if (snap) {
        identity = p.id
        model.body.position.copy(goal)
        model.body.rotation.y = p.yaw + Math.PI
        velocity.set(0, 0, 0)
      }
      if (snap || previous !== p) {
        const interval = now - received
        if (!snap && interval > 50) {
          velocity
            .subVectors(goal, last)
            .multiplyScalar(1000 / interval)
            .clampLength(0, 9)
          if (goal.distanceToSquared(last) < 0.0004) velocity.set(0, 0, 0)
        }
        previous = p
        received = now
        last.copy(goal)
      }
      // Predict only a fraction of a packet interval, then settle on the last known point.
      const age = now - received
      goal.addScaledVector(
        velocity,
        Math.min(age, 120) * 0.001 * Math.max(0, 1 - Math.max(0, age - 180) / 160),
      )
      const blend = 1 - Math.exp(-dt * 13)
      model.body.position.lerp(goal, blend)
      const delta = p.yaw + Math.PI - model.body.rotation.y
      model.body.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * blend
      person.shadow.visible = !seat
      person.animate(
        now * 0.012,
        age < 360 && velocity.lengthSq() > 0.02 ? 1 : 0,
        velocity.lengthSq() > 16,
        !!seat,
        seat === 'sit',
      )
    },
  }
}

export function remotePlayers(scene: T.Scene, height = walkingHeight) {
  const group = new T.Group()
  scene.add(group)
  const pool: ReturnType<typeof avatar>[] = []
  const rings = new Map<string, NonNullable<ReturnType<typeof localRingtone>>>()
  function silence() {
    for (const ring of rings.values()) ring.stop()
    rings.clear()
  }
  const strides = new Map<string, number>()
  const visible = new Map<string, ReturnType<typeof avatar>>()
  group.visible = false
  return {
    group,
    silence,
    draw(
      list: Neighbor[],
      position: T.Vector3,
      dt: number,
      yaw: number,
      rig?: { state: RigState; bike: T.Group; sled: T.Group },
    ) {
      for (const [id, ring] of rings) {
        if (
          !list.some(
            (p) => p.id === id && p.ringing && Math.hypot(p.x - position.x, p.z - position.z) <= 3,
          )
        ) {
          ring.stop()
          rings.delete(id)
        }
      }
      for (const [id, a] of visible)
        if (!list.some((p) => p.id === id)) {
          a.body.visible = false
          pool.push(a)
          visible.delete(id)
          strides.delete(id)
        }
      group.visible = list.length > 0
      for (const p of list) {
        if (p.ringing && Math.hypot(p.x - position.x, p.z - position.z) <= 3) {
          const ring = rings.get(p.id) ?? localRingtone()
          if (ring) {
            rings.set(p.id, ring)
            ring.update(p.x - position.x, p.z - position.z, yaw)
          }
        }
        let a = visible.get(p.id)
        if (!a) {
          a = pool.pop() ?? avatar(group, height, p.name.length)
          a.body.visible = true
          a.body.position.set(p.x, height(p.x, p.z), p.z)
          visible.set(p.id, a)
        }
        const seat =
          rig?.state.driver === p.id ? 'drive' : rig?.state.passenger === p.id ? 'sit' : undefined
        const beforeX = a.body.position.x,
          beforeZ = a.body.position.z
        a.update(p, dt, seat)
        const dx = a.body.position.x - beforeX,
          dz = a.body.position.z - beforeZ
        const distance = Math.hypot(dx, dz)
        if (seat || distance > dt * 11 || !dt) strides.delete(p.id)
        else if (distance > dt * 0.35) {
          const stride = (strides.get(p.id) ?? 0.6) + distance
          const length = distance > dt * 4 ? 1.82 : 1.32
          if (stride >= length)
            spatialSound(
              p.x - position.x,
              p.z - position.z,
              yaw,
              undefined,
              rig ? 'snow' : 'gravel',
            )
          strides.set(p.id, stride % length)
        }
        if (rig && seat) {
          const sit = seat === 'sit',
            mount = sit ? rig.sled : rig.bike
          a.body.position
            .set(0, sit ? -0.28 : 0.01, sit ? 0.13 : -0.245)
            .applyQuaternion(mount.quaternion)
            .add(mount.position)
          a.body.rotation.y = mount.rotation.y + Math.PI
        }
        const pos = a.body.position
        a.body.visible = Math.hypot(pos.x - position.x, pos.z - position.z) > 0.65
      }
    },
  }
}
export function villagePresence(scene: T.Scene) {
  const { group, draw } = remotePlayers(scene)
  let retry = 0
  let last = -Infinity,
    received = 0,
    busy = false,
    joined = false,
    version = 0
  let list: Neighbor[] = []
  let room = profile.room
  function leave(away = false) {
    if (!joined) return
    joined = false
    version++
    list = []
    last = -Infinity
    group.visible = false
    void nearby(away ? { away: true } : { leave: true }).catch(() => {})
  }
  window.addEventListener('pagehide', () => leave())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave()
  })
  return {
    group,
    update(now: number, dt: number, enabled: boolean, camera: T.PerspectiveCamera) {
      const previous = group.visible
      if (room !== profile.room) {
        room = profile.room
        version++
        list = []
        last = -Infinity
      }
      if (!profile.visible || !profile.name || document.hidden) leave()
      else if (!enabled) leave(true)
      else if (!busy && now - last > 160 + retry) {
        joined = true
        busy = true
        last = now
        const generation = version
        const { x, z } = camera.position
        void nearby({ x, z, yaw: camera.rotation.y })
          .then((players) => {
            if (version !== generation) return
            retry = 0
            list = players
            received = performance.now()
            profile.network = 'В селе рядом · ' + players.length
          })
          .catch((error) => {
            if (version !== generation) return
            if (['404', '409'].includes(error.message)) {
              profile.visible = false
              profile.network = error.message === '409' ? 'Сервер заполнен' : 'Сервер закрыт'
              return
            }
            retry = Math.min(3000, retry * 2 + 250)
            profile.network = 'Нет связи с игроками'
          })
          .finally(() => {
            busy = false
          })
      }
      if (now - received > 2500) list = []
      draw(list, camera.position, dt, camera.rotation.y)
      return previous || list.length > 0
    },
  }
}
