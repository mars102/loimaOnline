import { howl } from './WolfHowl'
import { climate } from '../world/Weather'
// Use the same unlocked context as footsteps on mobile.
function start(ctx: AudioContext) {
  const bus = ctx.createGain(),
    now = ctx.currentTime
  bus.connect(ctx.destination)
  bus.gain.value = 0
  bus.gain.setTargetAtTime(1, now, 0.45)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    level = ctx.createGain()
  wind.buffer = noise
  wind.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = 380
  filter.Q.value = 0.55
  level.gain.value = 0.14
  wind.connect(filter).connect(level).connect(bus)
  wind.start()
  let gust = 0,
    call = now + 2,
    wings = 0,
    nextHowl = now + 7,
    lastHowl = -Infinity
  function wolves(close = false) {
    const t = ctx.currentTime
    if (!close && t - lastHowl < 14) return
    howl(ctx, bus, close)
    lastHowl = t
    nextHowl = t + (climate.day.value < 0.4 ? 35 : 85) + Math.random() * 36
    call = Math.max(call, t + 7)
  }
  return {
    ctx,
    wolves,
    tick() {
      const t = ctx.currentTime
      if (t >= nextHowl) wolves()
      if (t > gust) {
        gust = t + 2 + Math.random() * 5
        filter.frequency.setTargetAtTime(250 + Math.random() * 500, t, 1.4)
        level.gain.setTargetAtTime(0.09 + Math.random() * 0.15, t, 1.2)
      }
      if (t > call) {
        call = t + 6 + Math.random() * 12
        const base = 1700 + Math.random() * 900
        for (const [i, pitch] of [1, 1.16, 0.85].entries()) {
          const at = t + i * 0.22,
            note = ctx.createOscillator(),
            gain = ctx.createGain()
          note.frequency.setValueAtTime(base * pitch, at)
          note.frequency.exponentialRampToValueAtTime(base * pitch * 0.82, at + 0.135)
          gain.gain.setValueAtTime(0, at)
          gain.gain.linearRampToValueAtTime(0.018, at + 0.025)
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.15)
          note.connect(gain).connect(bus)
          note.start(at)
          note.stop(at + 0.16)
        }
      }
    },
    flap() {
      const t = ctx.currentTime
      if (t < wings) return
      wings = t + 0.65
      for (let i = 0; i < 8; i++) {
        const at = t + i * 0.12,
          src = ctx.createBufferSource(),
          band = ctx.createBiquadFilter(),
          gain = ctx.createGain()
        src.buffer = noise
        band.type = 'bandpass'
        band.frequency.setValueAtTime(1500, at)
        band.frequency.exponentialRampToValueAtTime(320, at + 0.1)
        gain.gain.setValueAtTime(0, at)
        gain.gain.linearRampToValueAtTime(0.62 / (1 + i * 0.36), at + 0.024)
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.11)
        src.connect(band).connect(gain).connect(bus)
        src.start(at, i * 0.23, 0.12)
      }
    },
    stop() {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
      wind.stop(ctx.currentTime + 0.25)
      wind.onended = () => bus.disconnect()
    },
  }
}
let ambience: ReturnType<typeof start> | undefined
export function forestSound(ctx: AudioContext) {
  if (ambience?.ctx !== ctx) {
    stopForestSound()
    ambience = start(ctx)
  }
  ambience.tick()
}
export function wolfCall(close = false) {
  ambience?.wolves(close)
  return !!ambience
}
export function flutter() {
  ambience?.flap()
}
export function stopForestSound() {
  ambience?.stop()
  ambience = undefined
}
