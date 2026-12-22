import { forestSound, stopForestSound } from './ForestAudio'
import url from '../assets/audio/movement.wav?url'

type Surface = 'snow' | 'gravel' | 'wood'
const offsets = { snow: 0, gravel: 2, wood: 4 }
let ctx: AudioContext | undefined,
  bank: AudioBuffer | undefined,
  loading = false

export function outdoorAudio() {
  if (typeof AudioContext === 'undefined') return
  if (!ctx || ctx.state === 'closed') ctx = new AudioContext()
  const audio = ctx
  if (audio.state !== 'running') void audio.resume().catch(() => {})
  return audio
}

// Called directly by the start tap, even if the 3D scene is still loading.
export function unlockMovement() {
  const audio = outdoorAudio()
  if (!audio || loading || bank) return
  loading = true
  void fetch(url)
    .then((response) => response.arrayBuffer())
    .then((data) => audio.decodeAudioData(data))
    .then((decoded) => {
      bank = decoded
    })
    .catch(() => {})
    .finally(() => {
      loading = false
    })
}

function source(
  audio: AudioContext,
  buffer: AudioBuffer,
  offset: number,
  length: number,
  volume: number,
  rate: number,
  loop = false,
  destination: AudioNode = audio.destination,
) {
  const node = audio.createBufferSource(),
    gain = audio.createGain()
  node.buffer = buffer
  node.playbackRate.value = rate
  gain.gain.value = volume
  node.connect(gain).connect(destination)
  if (loop) {
    node.loop = true
    node.loopStart = offset
    node.loopEnd = Math.min(buffer.duration, offset + length)
    node.start(0, offset)
  } else node.start(0, offset, length)
  return { node, gain: gain.gain }
}

type Sound = ReturnType<typeof source>
let engine: { idle: Sound; drive: Sound; starter?: Sound } | undefined
let stride = 0,
  rest = 0.4,
  lastStep = -1
function stopEngine() {
  if (!engine || !ctx) return
  const now = ctx.currentTime
  for (const sound of [engine.starter, engine.idle, engine.drive]) {
    if (!sound) continue
    sound.gain.setTargetAtTime(0, now, 0.038)
    sound.node.stop(now + 0.22)
  }
  engine = undefined
}

export function silenceMovement() {
  stopForestSound()
  stopEngine()
  stride = 0
  rest = 0.4
}

export function movement(
  dt: number,
  distance: number,
  surface: Surface,
  speed: number | null,
  forest = false,
) {
  if (forest && ctx?.state === 'running' && !document.hidden) forestSound(ctx)
  if (!ctx || !bank || ctx.state !== 'running' || document.hidden) return
  if (speed !== null) {
    const now = ctx.currentTime
    if (!engine) {
      engine = {
        starter: source(ctx, bank, 6, 1, 0.71, 1),
        idle: source(ctx, bank, 7, 4, 0, 0.79, true),
        drive: source(ctx, bank, 11, 5, 0, 0.69, true),
      }
    }
    const power = Math.min(1, Math.abs(speed) / 12)
    const { idle, drive } = engine
    idle.node.playbackRate.setTargetAtTime(0.8 + 0.55 * power, now, 0.11)
    drive.node.playbackRate.setTargetAtTime(0.68 + 0.48 * power, now, 0.14)
    idle.gain.setTargetAtTime(0.42 * (1 - power), now, 0.12)
    drive.gain.setTargetAtTime(0.63 * Math.sqrt(power), now, 0.14)
    stride = 0
    rest = 0.4
    return
  }
  stopEngine()
  if (distance < 0.001 || distance > dt * 6.1 || dt <= 0) {
    rest += dt
    if (rest > 0.18) stride = 0
    return
  }
  const running = distance / dt > 4
  const length = running ? 1.82 : surface === 'wood' ? 1.06 : 1.32
  if (rest > 0.18) stride = length * 0.8
  rest = 0
  stride += distance
  if (stride < length) return
  stride -= length
  lastStep = (lastStep + 1 + Math.floor(Math.random() * 3)) % 4
  source(
    ctx,
    bank,
    offsets[surface] + lastStep * 0.5,
    0.5,
    running ? 0.68 : 0.51,
    (running ? 1.15 : 1) * (0.95 + Math.random() * 0.1),
  )
}

export function spatialSound(
  dx: number,
  dz: number,
  yaw: number,
  shot?: (audio: AudioContext, output: AudioNode) => void,
  surface: Surface = 'snow',
) {
  if (!ctx || ctx.state !== 'running' || document.hidden) return
  const d = Math.hypot(dx, dz),
    limit = shot ? 105 : 18
  if (d >= limit) return
  const gain = ctx.createGain()
  gain.gain.value = (1 - d / limit) / (1 + d / (shot ? 27 : 6))
  if (ctx.createStereoPanner) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, d)
    gain.connect(pan).connect(ctx.destination)
  } else gain.connect(ctx.destination)
  if (shot) shot(ctx, gain)
  else if (bank)
    source(
      ctx,
      bank,
      offsets[surface] + Math.floor(Math.random() * 4) * 0.5,
      0.5,
      0.56,
      0.95 + Math.random() * 0.15,
      false,
      gain,
    )
}
export function branchRustle(force: number) {
  if (!ctx || !bank || ctx.state !== 'running') return
  source(ctx, bank, 4, 0.13, 0.34 * force, 1.65)
  source(ctx, bank, 0.5, 0.36, 0.56 * force, 1.32)
}

export function growl() {
  const audio = outdoorAudio()
  if (!audio) return
  const now = audio.currentTime
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 1.35), audio.sampleRate)
  const samples = buffer.getChannelData(0)
  let phase = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate
    phase += (2 * Math.PI * (62 + 19 * Math.sin(t * 3) + 4 * Math.sin(t * 45))) / audio.sampleRate
    samples[i] =
      (Math.sin(phase) +
        0.55 * Math.sin(phase * 3) +
        0.45 * Math.sin(phase * 5) +
        Math.random() -
        0.5) *
      0.24 *
      (0.74 + 0.26 * Math.sin(t * 85)) *
      Math.sin((Math.PI * t) / 1.35)
  }
  const sound = audio.createBufferSource(),
    filter = audio.createBiquadFilter()
  sound.buffer = buffer
  filter.frequency.setValueAtTime(930, now)
  filter.frequency.exponentialRampToValueAtTime(270, now + 1.35)
  sound.connect(filter).connect(audio.destination)
  sound.start(now)
}

export function trafficSound(index: number) {
  let motor: Sound | undefined
  function stop() {
    if (!motor || !ctx) return
    motor.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
    motor.node.stop(ctx.currentTime + 0.2)
    motor = undefined
  }
  let pan: StereoPannerNode | undefined
  function update(distance: number, speed: number, balance: number) {
    if (!ctx || !bank || ctx.state !== 'running' || document.hidden || distance > 36) {
      stop()
      return
    }
    if (!motor) {
      pan = ctx.createStereoPanner?.()
      pan?.connect(ctx.destination)
      motor = source(ctx, bank, 11, 5, 0, 0.7, true, pan ?? ctx.destination)
    }
    const now = ctx.currentTime
    motor.node.playbackRate.setTargetAtTime(0.48 + index * 0.09 + speed * 0.04, now, 0.12)
    motor.gain.setTargetAtTime((0.08 + speed * 0.023) * (1 - distance / 36) ** 2, now, 0.08)
    pan?.pan.setTargetAtTime(balance * 0.85, now, 0.09)
  }
  return { update, stop }
}

let barkBuffer: AudioBuffer | undefined
export function bark(distance: number, pan: number, rate: number) {
  if (!ctx || ctx.state !== 'running' || distance >= 32 || document.hidden) return
  if (!barkBuffer) {
    const n = Math.floor(ctx.sampleRate * 0.28)
    barkBuffer = ctx.createBuffer(1, n, ctx.sampleRate)
    const data = barkBuffer.getChannelData(0)
    let phase = 0
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate
      phase +=
        ((120 + 112 * Math.sin(Math.min(1, t / 0.135) * Math.PI) + Math.random() * 12) *
          2 *
          Math.PI) /
        ctx.sampleRate
      const voiced =
        Math.sin(phase) +
        0.75 * Math.sin(phase * 3) +
        0.58 * Math.sin(phase * 5) +
        0.28 * Math.sin(phase * 8)
      data[i] =
        Math.tanh(voiced + (Math.random() - 0.5) * 0.76) *
        Math.min(1, t * 120) *
        Math.exp(-t * 9) *
        (1 - i / n)
    }
  }
  const stereo = ctx.createStereoPanner?.()
  if (stereo) {
    stereo.pan.value = Math.max(-1, Math.min(1, pan))
    stereo.connect(ctx.destination)
  }
  source(
    ctx,
    barkBuffer,
    0,
    barkBuffer.duration,
    0.57 * (1 - distance / 32) ** 2,
    rate,
    false,
    stereo ?? ctx.destination,
  )
}
