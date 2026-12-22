import type { Battle } from '../../stores/profile'
import { wolfCall } from '../../systems/ForestAudio'
import { howl } from '../../systems/WolfHowl'
import { createLyokha } from '../../entities/Lyokha'
import * as T from 'three'
import { doorZ } from '../cabin/cabin'

function shape(
  parent: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  kind = 'oval',
) {
  const geo =
    kind === 'oval'
      ? new T.SphereGeometry(1, 12, 8)
      : kind === 'tip'
        ? new T.ConeGeometry(1, 2, 8)
        : new T.BoxGeometry(2, 2, 2)
  const mat =
    kind === 'glow'
      ? new T.MeshBasicMaterial({ color, toneMapped: false })
      : new T.MeshStandardMaterial({ color })
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}
function wolf() {
  const g = new T.Group(),
    fur = 0x41404a,
    bib = 0x97928a,
    black = 0x181821
  g.name = 'Wolf'
  shape(g, fur, 0, 0.78, 0, 0.33, 0.36, 0.78)
  shape(g, fur, 0, 0.89, -0.75, 0.13, 0.14, 0.56).rotation.x = 0.64
  shape(g, bib, 0, 0.85, 0.48, 0.34, 0.43, 0.33)
  shape(g, fur, 0, 1.04, 0.61, 0.32, 0.31, 0.32)
  shape(g, bib, 0, 1, 0.91, 0.156, 0.112, 0.23)
  shape(g, black, 0, 1, 1.095, 0.105, 0.065, 0.07)
  shape(g, 0x561621, 0, 0.89, 0.92, 0.116, 0.061, 0.17)
  shape(g, fur, 0, 0.83, 0.9, 0.14, 0.042, 0.17)
  const legs = []
  for (const s of [-1, 1]) {
    shape(g, fur, 0.18 * s, 1.32, 0.56, 0.117, 0.18, 0.11, 'tip').rotation.z = -s * 0.22
    shape(g, black, 0.13 * s, 1.1, 0.895, 0.092, 0.057, 0.032).rotation.z = s * 0.32
    shape(g, 0xff1212, 0.13 * s, 1.1, 0.92, 0.056, 0.026, 0.018, 'glow').rotation.z = s * 0.32
    shape(g, 0xfff4dd, 0.095 * s, 0.89, 1, 0.027, 0.055, 0.025, 'tip').rotation.x = Math.PI
    for (const end of [-1, 1]) {
      const leg = new T.Group()
      leg.position.set(s * 0.192, 0.72, end * 0.46)
      g.add(leg)
      shape(leg, fur, 0, -0.165, 0, 0.124, 0.255, 0.145)
      shape(leg, bib, 0, -0.473, 0, 0.068, 0.206, 0.078)
      shape(leg, black, 0, -0.65, 0.04, 0.088, 0.061, 0.132)
      legs.push(leg)
    }
  }
  return { g, legs, fall: -1, base: new T.Vector3(), push: new T.Vector3() }
}
function soundtrack() {
  let ctx: AudioContext | undefined,
    beat = 0,
    next = 0
  function note(
    hz: number,
    end: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
  ) {
    if (!ctx) return
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    osc.type = type
    osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(end, now + length)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(now + length)
  }
  return {
    start() {
      if (typeof AudioContext === 'undefined') return
      ctx ??= new AudioContext()
      void ctx.resume().catch(() => {})
      beat = 0
      next = ctx.currentTime + 1
      if (!wolfCall(true)) howl(ctx, ctx.destination, true)
    },
    tick() {
      if (!ctx || ctx.currentTime < next) return
      next = ctx.currentTime + 0.19
      const root = [110, 110, 87.31, 98][Math.floor(beat / 8) % 4]
      note(root, root * 0.99, 0.23, 0.092, 'triangle')
      if (beat % 2 === 0) note(162, 38, 0.16, 0.18)
      else note(6200, 2200, 0.046, 0.023, 'square')
      const lead = root * [2, 3, 4, 3, 2, 2.38, 3, 4][beat % 8]
      note(lead, lead, 0.16, 0.032, 'sawtooth')
      beat++
    },
    burst() {
      note(183, 22, 0.14, 0.24, 'sawtooth')
      note(930, 57, 0.09, 0.11, 'square')
    },
    stop() {
      if (ctx) void ctx.close().catch(() => {})
      ctx = undefined
    },
  }
}

export function createPack(
  scene: T.Scene,
  doorX: number,
  free: (x: number, z: number, r: number) => boolean,
  openDoor?: (amount: number) => void,
  blood?: (p: T.Vector3, d: T.Vector3, large: boolean) => void,
  ground: (x: number, z: number) => number = () => 0,
) {
  const waveSizes = [3, 4, 5]
  const wolves = Array.from({ length: waveSizes.reduce((sum, n) => sum + n, 0) }, wolf)
  const { man, flash, pose } = createLyokha()
  scene.add(man, ...wolves.map((w) => w.g))
  const audio = soundtrack()
  let stage: 'idle' | 'waiting' | 'fight' | 'rescue' | 'saved' | 'won' = 'idle'
  let wave = 0,
    hp = 100,
    time = 0,
    bite = 0,
    burst = 0
  const rescueView = new T.Vector3()
  function frameRescue() {
    // Pick a clear sight line to the doorway before the camera cuts.
    let best = -Infinity
    for (const angle of [0.35, 0, 0.62, -0.17]) {
      const x = doorX + 4.8 * Math.sin(angle),
        z = doorZ + 4.8 * Math.cos(angle)
      let score = 5
      for (const { g } of living()) {
        const dx = g.position.x - doorX,
          dz = g.position.z - doorZ - 1
        const t = T.MathUtils.clamp(
          (dx * (x - doorX) + dz * (z - doorZ - 1)) / ((x - doorX) ** 2 + (z - doorZ - 1) ** 2),
          0,
          1,
        )
        score = Math.min(score, Math.hypot(dx - t * (x - doorX), dz - t * (z - doorZ - 1)))
      }
      if (score > best) {
        best = score
        rescueView.set(x, 1.82, z)
      }
    }
  }
  const living = () => wolves.filter((w) => w.g.visible && w.fall < 0)
  function down(w: (typeof wolves)[number], point: T.Vector3, direction: T.Vector3) {
    w.base.copy(w.g.position)
    w.push.copy(direction).multiplyScalar(0.39)
    w.fall = 0
    w.g.userData.dead = true
    for (const m of w.g.children)
      if (m instanceof T.Mesh && m.material instanceof T.MeshBasicMaterial) m.visible = false
    blood?.(point, direction, true)
  }
  function falls(dt: number) {
    for (const w of wolves) {
      if (w.fall < 0 || w.fall >= 0.64) continue
      w.fall += dt
      const t = T.MathUtils.smoothstep(w.fall, 0, 0.64)
      const g = w.g
      const angle = t * 1.52
      const kick = Math.sin(Math.min(1, w.fall / 0.28) * Math.PI)
      g.rotation.z = angle
      g.rotation.x = -kick * 0.25
      g.position.copy(w.base).addScaledVector(w.push, Math.min(1, t * 3))
      // Pivot on the torso so the feet leave the snow as the wolf rolls.
      g.position.x += Math.cos(g.rotation.y) * 0.65 * Math.sin(angle)
      g.position.z -= Math.sin(g.rotation.y) * 0.65 * Math.sin(angle)
      g.position.y =
        T.MathUtils.lerp(w.base.y, ground(g.position.x, g.position.z) + 0.31, t) + 0.085 * kick
      for (const leg of w.legs) leg.rotation.x *= 1 - t
    }
  }
  let receivedBites = 0
  function reset() {
    receivedBites = 0
    audio.stop()
    man.visible = false
    openDoor?.(0)
    for (const w of wolves) {
      w.g.visible = false
      w.g.userData.dead = false
      w.g.userData.prep = 0
      w.g.userData.warning = false
      w.g.rotation.set(0, 0, 0, 'YXZ')
      w.fall = -1
      for (const m of w.g.children) m.visible = true
    }
    stage = 'idle'
    hp = 100
    wave = time = bite = 0
  }
  reset()
  function spawn(p: T.Vector3) {
    wave++
    stage = 'fight'
    const offset = Math.random() * Math.PI * 2
    const first = waveSizes.slice(0, wave - 1).reduce((sum, n) => sum + n, 0)
    for (let i = 0; i < waveSizes[wave - 1]; i++) {
      const w = wolves[first + i]
      if (w.g.userData.dead) continue
      for (let j = 0; j < 90; j++) {
        const a = offset + i * 2.4 + j * 0.38,
          d = 13 + i * 1.7 - j * 0.08
        const x = p.x + Math.sin(a) * d,
          z = p.z + Math.cos(a) * d
        if (!free(x, z, 0.49)) continue
        w.g.position.set(x, 0, z)
        w.g.visible = true
        break
      }
    }
  }
  function rescue() {
    stage = 'rescue'
    time = burst = 0
    frameRescue()
    man.visible = true
    flash.visible = false
    man.rotation.y = 0
    man.position.set(doorX, 0, doorZ - 0.43)
  }
  function follow(battle: Battle | null, dt: number) {
    if (battle && battle.bites < receivedBites) receivedBites = 0
    if (!battle?.wave) {
      if (stage === 'fight' || stage === 'waiting') {
        stage = 'idle'
        audio.stop()
      }
      for (const w of living()) w.g.visible = false
      return
    }
    if (battle.wave === 4) {
      if (stage !== 'won') {
        stage = 'won'
        time = 0
        audio.stop()
      }
      return
    }
    if (stage === 'idle') audio.start()
    if (battle.wait > 0) {
      if (stage === 'fight') hp = Math.min(100, hp + 25)
      stage = 'waiting'
      time = 3 - battle.wait
      wave = battle.wave - 1
      return
    }
    stage = 'fight'
    wave = battle.wave
    for (const enemy of battle.wolves) {
      const w = wolves[enemy.index]
      if (!w || w.g.userData.dead) continue
      const { g, legs } = w
      const blend = g.visible ? 1 - Math.exp(-dt * 12) : 1
      g.visible = true
      g.position.x += (enemy.x - g.position.x) * blend
      g.position.z += (enemy.z - g.position.z) * blend
      const turn = enemy.yaw - g.rotation.y
      g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
      const poised = enemy.mode === 'windup'
      const stride = poised || enemy.mode === 'watch' ? 0 : Math.sin(time * 13 + enemy.index)
      g.position.y =
        ground(g.position.x, g.position.z) + (poised ? 0.04 : 0.14) + Math.abs(stride) * 0.115
      g.rotation.x = poised ? 0.19 : enemy.mode === 'recover' ? -0.1 : 0
      g.userData.warning = poised && enemy.attacking
      legs.forEach((leg, i) => (leg.rotation.x = stride * (i === 0 || i === 3 ? 0.58 : -0.58)))
    }
    if (battle.bites > receivedBites) {
      hp -= 20 * (battle.bites - receivedBites)
      if (hp <= 0) rescue()
    }
    receivedBites = battle.bites
  }
  function update(p: T.Vector3, dt: number, battle?: Battle | null) {
    time += dt
    falls(dt)
    if (stage === 'waiting' || stage === 'fight') audio.tick()
    if (battle !== undefined && stage === 'saved' && time >= 4.7) stage = 'idle'
    if (battle !== undefined && stage !== 'rescue' && stage !== 'saved') {
      follow(battle, dt)
      return
    }
    if (stage === 'waiting' && time > 3) spawn(p)
    if (stage === 'fight') {
      bite -= dt
      const pack = living()
      if (!pack.length) {
        time = 0
        stage = wave === waveSizes.length ? 'won' : 'waiting'
        if (stage === 'won') audio.stop()
        hp = Math.min(100, hp + 25)
        return
      }
      for (const { g, legs } of pack) {
        const pos = g.position,
          dx = p.x - pos.x,
          dz = p.z - pos.z,
          d = Math.hypot(dx, dz)
        const angle = Math.atan2(dx, dz)
        const flank = d > 4.5 ? ((wolves.findIndex((w) => w.g === g) % 3) - 1) * 0.52 : 0
        g.rotation.y = angle + flank
        const stride = Math.sin(time * 13 + g.id)
        legs.forEach((leg, i) => (leg.rotation.x = stride * (i === 0 || i === 3 ? 0.58 : -0.58)))
        pos.y = 0.14 + Math.abs(stride) * 0.115
        if (d > 1.82) {
          g.userData.warning = false
          g.userData.prep = 0
          for (const turn of [0, 0.5, -0.5, 1, -1, 1.55, -1.55]) {
            const step = Math.min(d - 1.79, dt * (1.55 + wave * 0.34))
            const x = pos.x + Math.sin(angle + flank + turn) * step,
              z = pos.z + Math.cos(angle + flank + turn) * step
            if (
              pack.some(
                (other) =>
                  other.g !== g &&
                  Math.hypot(x - other.g.position.x, z - other.g.position.z) < 1.02 &&
                  Math.hypot(pos.x - other.g.position.x, pos.z - other.g.position.z) >
                    Math.hypot(x - other.g.position.x, z - other.g.position.z),
              )
            )
              continue
            if (!free(x, z, 0.33)) continue
            pos.set(x, pos.y, z)
            break
          }
        } else if (bite <= 0) {
          g.userData.prep = (g.userData.prep ?? 0) + dt
          g.userData.warning = true
          if (g.userData.prep < 0.42) {
            pos.y = 0.04
            continue
          }
          for (const other of pack) {
            other.g.userData.prep = 0
            other.g.userData.warning = false
          }
          pos.y += 0.21
          hp -= 20
          bite = 1.15
          if (hp <= 0) {
            rescue()
            break
          }
        }
      }
    }
    if (stage === 'rescue') {
      openDoor?.(T.MathUtils.smoothstep(time, 0, 0.46) - T.MathUtils.smoothstep(time, 1.18, 1.74))
      const walk = T.MathUtils.clamp((time - 0.26) / 1.13, 0, 1)
      man.position.z = doorZ - 0.43 + walk * 2.08
      man.position.y = 0.12 * (1 - T.MathUtils.smoothstep(walk, 0.42, 0.8))
      const targets = living()
      const target = targets[0]?.g
      if (target && time > 1.22) man.lookAt(target.position.x, 0, target.position.z)
      flash.visible = time < burst - 0.04
      if (time > 1.3 && target && time > burst) {
        burst = time + 0.105
        flash.visible = true
        audio.burst()
        if (time > 1.85 + (waveSizes[wave - 1] - targets.length) * 0.32) {
          const impact = target.position.clone()
          impact.y += 0.83
          down(targets[0], impact, impact.clone().sub(man.position).normalize())
        }
      }
      pose(time, walk < 1 ? 1 : 0, false)
      if (!target && time > 3) {
        man.lookAt(p.x, 0, p.z)
        stage = 'saved'
        hp = 100
        time = 0
        audio.stop()
        if (
          typeof speechSynthesis !== 'undefined' &&
          typeof SpeechSynthesisUtterance !== 'undefined'
        ) {
          const voice = new SpeechSynthesisUtterance('Ты чё, друг, устал?')
          voice.lang = 'ru-RU'
          voice.pitch = 0.78
          speechSynthesis.speak(voice)
        }
      }
    }
    if (stage === 'saved' && man.visible) {
      flash.visible = false
      if (time < 2.6) {
        const dist = Math.hypot(rescueView.x - doorX, rescueView.z - man.position.z)
        const close = 1.27
        rescueView.x = doorX + ((rescueView.x - doorX) * close) / dist
        rescueView.z = man.position.z + ((rescueView.z - man.position.z) * close) / dist
        rescueView.y = 1.64
        man.lookAt(rescueView.x, 0, rescueView.z)
        pose(time, 0, true)
      } else {
        const t = time - 2.6
        openDoor?.(T.MathUtils.smoothstep(t, 0, 0.45) - T.MathUtils.smoothstep(t, 1.56, 2.02))
        man.rotation.y = Math.PI
        man.position.z = doorZ + 1.65 - 2.12 * T.MathUtils.clamp((t - 0.34) / 1.22, 0, 1)
        pose(t, 1, false)
        if (t > 2.02) man.visible = false
      }
    }
  }
  return {
    dismiss() {
      man.visible = false
      openDoor?.(0)
    },
    get speaking() {
      return stage === 'saved' && time < 2.6
    },
    reset,
    fallen(o: T.Object3D) {
      const w = wolves.find((w) => w.g === o)
      if (!w) return
      w.g.visible = true
      w.g.userData.dead = true
      w.fall = 1
      w.g.rotation.z = 1.52
      w.g.position.y = ground(o.position.x, o.position.z) + 0.31
    },
    update,
    start() {
      stage = 'waiting'
      time = 0
      audio.start()
    },
    get health() {
      return hp
    },
    bearStrike() {
      hp -= 20
      if (hp > 0) return false
      hp = 100
      return true
    },
    heal() {
      hp = Math.min(100, hp + 40)
    },
    get finished() {
      return stage === 'saved' || stage === 'won'
    },
    get active() {
      return stage === 'fight' || stage === 'waiting' || stage === 'rescue'
    },
    rescueView,
    get rescuing() {
      return stage === 'rescue'
    },
    get targets() {
      return living().map((w) => w.g)
    },
    hit(obj: T.Object3D, point?: T.Vector3, direction?: T.Vector3) {
      const victim = living().find((w) => w.g.getObjectById(obj.id))
      if (!victim) return false
      down(victim, point ?? victim.g.position, direction ?? new T.Vector3())
      return true
    },
    hint(p: T.Vector3, yaw: number) {
      if (stage === 'saved' && time < 6) return 'Лёха: «Ты чё, друг, устал?»'
      if (stage === 'won' && time < 7) return '★ Все три волны отбиты!'
      if (stage === 'rescue') return 'Лёха спешит на помощь!'
      if (stage === 'waiting')
        return 'Волна ' + (wave + 1) + ' / 3 через ' + Math.ceil(3 - time) + ' с · ♥ ' + hp
      if (stage !== 'fight') return ''
      if (living().some((w) => w.g.userData.warning))
        return 'Волк готовится к прыжку · Отступи! · ♥ ' + hp
      const pack = living().sort(
        (a, b) => a.g.position.distanceToSquared(p) - b.g.position.distanceToSquared(p),
      )
      const pos = pack[0]?.g.position
      const direction = pos ? Math.atan2(pos.x - p.x, p.z - pos.z) + yaw : 0
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
        ((Math.round((direction * 4) / Math.PI) % 8) + 8) % 8
      ]
      return 'Волна ' + wave + '/3 · ♥ ' + hp + ' · Волки ' + pack.length + ' ' + arrow
    },
  }
}
