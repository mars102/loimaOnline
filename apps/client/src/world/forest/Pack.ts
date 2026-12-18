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
  return { g, legs }
}
function helper() {
  const man = new T.Group(),
    coat = 0x485034
  man.name = 'Лёха'
  shape(man, coat, 0, 1, 0, 0.34, 0.5, 0.24)
  shape(man, 0xd39872, 0, 1.59, 0, 0.18, 0.215, 0.178)
  shape(man, 0x482f22, 0, 1.5, 0.085, 0.17, 0.158, 0.135)
  shape(man, 0x292635, 0, 1.755, 0, 0.202, 0.13, 0.208)
  for (const s of [-1, 1]) {
    shape(man, 0x222531, s * 0.15, 0.42, 0, 0.119, 0.44, 0.134, 'box')
    shape(man, 0x201c1a, s * 0.15, 0.1, 0.036, 0.13, 0.105, 0.184, 'box')
    shape(man, 0x211718, s * 0.067, 1.63, 0.163, 0.022, 0.018, 0.02)
    shape(man, coat, s * 0.238, 1.27, 0.23, 0.106, 0.12, 0.32)
  }
  shape(man, 0x23252b, 0, 1.33, 0.4, 0.15, 0.105, 0.41, 'box')
  shape(man, 0x424730, 0.074, 1.17, 0.52, 0.14, 0.13, 0.13, 'box')
  shape(man, 0x202129, 0, 1.34, 0.99, 0.05, 0.05, 0.38, 'box')
  const flash = shape(man, 0xffc34f, 0, 1.34, 1.42, 0.12, 0.12, 0.23, 'glow')
  return { man, flash }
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
      for (const hz of [330, 347, 658]) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = ctx.currentTime
        osc.frequency.setValueAtTime(hz * 0.65, t)
        osc.frequency.exponentialRampToValueAtTime(hz * 1.35, t + 0.58)
        osc.frequency.linearRampToValueAtTime(hz * 1.24, t + 1.6)
        osc.frequency.exponentialRampToValueAtTime(hz * 0.7, t + 2.55)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(0.105, t + 0.5)
        gain.gain.linearRampToValueAtTime(0, t + 2.55)
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(t + 2.55)
      }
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
) {
  const wolves = Array.from({ length: 5 }, wolf)
  const { man, flash } = helper()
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
    for (const angle of [0.58, -0.58, 0, 0.92, -0.92]) {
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
  const living = () => wolves.filter((w) => w.g.visible)
  function reset() {
    audio.stop()
    man.visible = false
    for (const w of wolves) w.g.visible = false
    stage = 'idle'
    hp = 100
    wave = time = bite = 0
  }
  reset()
  function spawn(p: T.Vector3) {
    wave++
    stage = 'fight'
    const offset = Math.random() * Math.PI * 2
    for (let i = 0; i < wave + 2; i++) {
      const w = wolves[i]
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
  function update(p: T.Vector3, dt: number) {
    time += dt
    if (stage === 'waiting' || stage === 'fight') audio.tick()
    if (stage === 'waiting' && time > 3) spawn(p)
    if (stage === 'fight') {
      bite -= dt
      const pack = living()
      if (!pack.length) {
        time = 0
        stage = wave === 3 ? 'won' : 'waiting'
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
        g.rotation.y = angle
        const stride = Math.sin(time * 13 + g.id)
        legs.forEach((leg, i) => (leg.rotation.x = stride * (i === 0 || i === 3 ? 0.58 : -0.58)))
        pos.y = 0.14 + Math.abs(stride) * 0.115
        if (d > 1.82) {
          for (const turn of [0, 0.5, -0.5, 1, -1, 1.55, -1.55]) {
            const step = Math.min(d - 1.79, dt * (1.55 + wave * 0.34))
            const x = pos.x + Math.sin(angle + turn) * step,
              z = pos.z + Math.cos(angle + turn) * step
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
          pos.y += 0.21
          hp -= 20
          bite = 1.15
          if (hp <= 0) {
            stage = 'rescue'
            time = burst = 0
            frameRescue()
            man.visible = true
            flash.visible = false
            man.position.set(doorX, 0, doorZ + 0.1)
            break
          }
        }
      }
    }
    if (stage === 'rescue') {
      man.position.z = doorZ + 0.12 + Math.min(time, 1.3) * 1.12
      const targets = living()
      const target = targets[0]?.g
      if (target) man.lookAt(target.position.x, 0, target.position.z)
      flash.visible = time < burst - 0.04
      if (time > 1.3 && target && time > burst) {
        burst = time + 0.105
        flash.visible = true
        audio.burst()
        if (time > 1.85 + (wave + 2 - targets.length) * 0.32) target.visible = false
      }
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
  }
  return {
    reset,
    update,
    start() {
      stage = 'waiting'
      time = 0
      audio.start()
    },
    get health() {
      return hp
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
    hit(obj: T.Object3D) {
      const victim = living().find((w) => w.g.getObjectById(obj.id))
      if (!victim) return false
      victim.g.visible = false
      return true
    },
    hint(p: T.Vector3, yaw: number) {
      if (stage === 'saved' && time < 6) return 'Лёха: «Ты чё, друг, устал?»'
      if (stage === 'won' && time < 7) return '★ Все три волны отбиты!'
      if (stage === 'rescue') return 'Лёха спешит на помощь!'
      if (stage === 'waiting')
        return 'Волна ' + (wave + 1) + ' / 3 через ' + Math.ceil(3 - time) + ' с · ♥ ' + hp
      if (stage !== 'fight') return ''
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
