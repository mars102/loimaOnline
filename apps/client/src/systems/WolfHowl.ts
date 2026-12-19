// A soft onset, a drifting sustained vowel and a falling tail for each voice.
export function howl(ctx: AudioContext, out: AudioNode, close = false) {
  const wave = ctx.createPeriodicWave(
    new Float32Array(7),
    new Float32Array([0, 1, 0.34, 0.15, 0.058, 0.025, 0.009]),
  )
  const side = Math.random() < 0.5 ? -1 : 1
  const start = ctx.currentTime + 0.03
  function voice(offset: number, pitch: number, duration: number, pan: number, volume: number) {
    const at = start + offset
    const source = ctx.createOscillator(),
      gain = ctx.createGain(),
      panner = ctx.createStereoPanner()
    source.setPeriodicWave(wave)
    panner.pan.value = pan
    const contour = new Float32Array(160)
    const phase = Math.random() * 6.28
    for (let i = 0; i < contour.length; i++) {
      const u = i / (contour.length - 1),
        t = u * duration
      const rise = 1 - Math.exp(-u * 16)
      const tail = Math.max(0, (u - 0.72) / 0.28)
      const drift =
        0.019 * Math.sin(5 * t + phase) + 0.008 * Math.sin(28 * t) + 0.004 * (Math.random() - 0.5)
      contour[i] = pitch * (0.62 + 0.43 * rise - 0.12 * u - 0.34 * tail * tail + drift)
    }
    source.frequency.setValueCurveAtTime(contour, at, duration)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + duration * 0.17)
    gain.gain.linearRampToValueAtTime(volume * 0.67, at + duration * 0.67)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    source.connect(gain).connect(panner).connect(out)
    const echo = ctx.createDelay(),
      reflection = ctx.createGain()
    echo.delayTime.value = 0.29
    reflection.gain.value = 0.18
    panner.connect(echo).connect(reflection).connect(out)
    source.start(at)
    source.stop(at + duration)
  }
  const pitch = 350 + Math.random() * 65
  voice(0, pitch, close ? 2.9 : 4.1, side * 0.44, close ? 0.17 : 0.081)
  voice(close ? 0.75 : 2.55, pitch * 1.21, close ? 2.3 : 3.55, -side * 0.63, close ? 0.09 : 0.042)
  if (close || Math.random() < 0.45)
    voice(close ? 1.12 : 3.4, pitch * 0.84, 2.85, -side * 0.25, close ? 0.065 : 0.032)
}
