import { outdoorAudio } from './MovementAudio'
export function playChime(
  sound: AudioContext,
  output: AudioNode,
  voice: boolean,
  tones?: Set<OscillatorNode>,
) {
  const notes = voice ? [659, 880, 988, 880, 659, 880] : [660, 880]
  notes.forEach((hz, i) => {
    const osc = sound.createOscillator(),
      gain = sound.createGain()
    const t = sound.currentTime + i * 0.16
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.exponentialRampToValueAtTime(voice ? 0.145 : 0.055, t + 0.016)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.155)
    osc.connect(gain).connect(output)
    if (tones) {
      tones.add(osc)
      osc.onended = () => tones.delete(osc)
    }
    osc.start(t)
    osc.stop(t + 0.16)
  })
}
export function localRingtone() {
  const audio = outdoorAudio()
  if (!audio || audio.state !== 'running') return
  const gain = audio.createGain(),
    pan = audio.createStereoPanner()
  const tones = new Set<OscillatorNode>()
  gain.connect(pan).connect(audio.destination)
  let next = 0
  return {
    update(dx: number, dz: number, yaw: number) {
      const d = Math.hypot(dx, dz)
      gain.gain.setTargetAtTime(
        0.48 * Math.min(1, Math.max(0, (3.2 - d) / 2.2)),
        audio.currentTime,
        0.035,
      )
      pan.pan.setTargetAtTime(
        (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(0.5, d),
        audio.currentTime,
        0.035,
      )
      if (audio.currentTime >= next) {
        playChime(audio, gain, true, tones)
        next = audio.currentTime + 2.1
      }
    },
    stop() {
      for (const tone of tones) tone.stop()
      gain.disconnect()
      pan.disconnect()
    },
  }
}
