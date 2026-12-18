import url from '../assets/audio/shotgun.wav?url'

// Each 420 ms section is an independent sound rendered by art/audio/shotgun.py.
const index = { unlock: 0, eject: 1, seatLeft: 2, seatRight: 3, lock: 4, dry: 5 }
export type ShotgunCue = keyof typeof index

export function shotgunAudio() {
  let buffer: AudioBuffer | undefined
  let loading = false
  let pending: Promise<ArrayBuffer | null> | undefined
  function preload() {
    if (!pending && !buffer && typeof AudioContext !== 'undefined') {
      pending = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null)
    }
  }
  preload()
  async function decode(ctx: AudioContext) {
    if (buffer || loading) return
    loading = true
    preload()
    try {
      const data = await pending
      if (data) buffer = await ctx.decodeAudioData(data)
    } catch {
      // Retry on the next shot if the browser interrupted decoding.
    } finally {
      loading = false
      pending = undefined
    }
  }
  function play(ctx: AudioContext, cue: ShotgunCue, pan = 0) {
    if (!buffer) {
      void decode(ctx)
      return
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 0.984 + Math.random() * 0.032
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      source.connect(panner).connect(ctx.destination)
    } else source.connect(ctx.destination)
    source.start(0, index[cue] * 0.42, 0.42)
  }
  return { decode, play }
}
