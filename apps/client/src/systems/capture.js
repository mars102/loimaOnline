/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// 8 kHz mono with logarithmic companding, 40 ms per transferable frame.
class Capture extends AudioWorkletProcessor {
  phase = 0
  sum = 0
  count = 0
  frame = new Uint8Array(320)
  index = 0
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return true
    for (const sample of channel) {
      this.sum += sample
      this.count++
      this.phase += 8000
      if (this.phase < sampleRate) continue
      this.phase -= sampleRate
      const x = Math.max(-1, Math.min(1, this.sum / this.count))
      this.sum = this.count = 0
      this.frame[this.index++] =
        128 + Math.round((Math.sign(x) * 127 * Math.log1p(255 * Math.abs(x))) / Math.log(256))
      if (this.index === 320) {
        this.port.postMessage(this.frame, [this.frame.buffer])
        this.frame = new Uint8Array(320)
        this.index = 0
      }
    }
    return true
  }
}
registerProcessor('loima-capture', Capture)
