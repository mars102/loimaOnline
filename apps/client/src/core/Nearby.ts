import * as T from 'three'
import { nearby, profile, type Neighbor } from '../stores/profile'
import { winterPerson } from '../entities/WinterPerson'
import { walkingHeight } from '../world/village/terrain'

function avatar(group: T.Group) {
  const model = winterPerson(group, 'Сосед', 0, 0x236670, 0xd18d37)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 72
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, transparent: true }))
  label.position.y = 2.14
  model.body.add(label)
  let name = ''
  const goal = new T.Vector3()
  return {
    body: model.body,
    update(p: Neighbor, dt: number) {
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
      goal.set(p.x, walkingHeight(p.x, p.z), p.z)
      const distance = model.body.position.distanceTo(goal)
      model.body.position.lerp(goal, distance > 6 ? 1 : 1 - Math.exp(-dt * 7))
      model.body.rotation.y = p.yaw + Math.PI
      const swing = distance > 0.08 ? Math.sin(performance.now() * 0.012) * 0.43 : 0
      model.legs[0].rotation.x = model.arm.rotation.x = swing
      model.legs[1].rotation.x = model.left.rotation.x = -swing
    },
  }
}

export function villagePresence(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const pool: ReturnType<typeof avatar>[] = []
  const visible = new Map<string, ReturnType<typeof avatar>>()
  let last = -Infinity,
    received = 0,
    busy = false,
    joined = false,
    version = 0
  let list: Neighbor[] = []
  let room = profile.room
  function leave() {
    if (!joined) return
    joined = false
    version++
    list = []
    last = -Infinity
    group.visible = false
    void nearby({ leave: true }).catch(() => {})
  }
  window.addEventListener('pagehide', leave)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave()
  })
  return {
    group,
    update(now: number, dt: number, enabled: boolean, camera: T.PerspectiveCamera) {
      const previous = visible.size
      if (room !== profile.room) {
        room = profile.room
        version++
        list = []
        last = -Infinity
      }
      if (!enabled || !profile.visible || !profile.name || document.hidden) leave()
      else if (!busy && now - last > 650) {
        joined = true
        busy = true
        last = now
        const generation = version
        const { x, z } = camera.position
        void nearby({ x, z, yaw: camera.rotation.y })
          .then((players) => {
            if (version !== generation) return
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
            profile.network = 'Нет связи с игроками'
          })
          .finally(() => {
            busy = false
          })
      }
      if (now - received > 5000) list = []
      for (const [id, a] of visible)
        if (!list.some((p) => p.id === id)) {
          a.body.visible = false
          pool.push(a)
          visible.delete(id)
        }
      group.visible = list.length > 0
      for (const p of list) {
        let a = visible.get(p.id)
        if (!a) {
          a = pool.pop() ?? avatar(group)
          a.body.visible = true
          a.body.position.set(p.x, walkingHeight(p.x, p.z), p.z)
          visible.set(p.id, a)
        }
        a.update(p, dt)
        const pos = a.body.position
        a.body.visible = Math.hypot(pos.x - camera.position.x, pos.z - camera.position.z) > 0.65
      }
      return previous > 0 || visible.size > 0
    },
  }
}
