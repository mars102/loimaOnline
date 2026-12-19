export const profiles = {
  low: { pixels: 730000, ratio: 1, flakes: 0.32, reach: 45 },
  normal: { pixels: 1550000, ratio: 1.75, flakes: 0.64, reach: 56 },
  high: { pixels: 2450000, ratio: 2.25, flakes: 0.88, reach: 65 },
  ultra: { pixels: 4500000, ratio: 3, flakes: 1, reach: 80 },
}
type Level = keyof typeof profiles
const levels: Level[] = ['low', 'normal', 'high']
export class AdaptiveQuality {
  private index: number
  private duration = 0
  private frames = 0
  private good = 0
  constructor(private mobile: boolean) {
    this.index = mobile ? 1 : 2
  }
  resolve(choice: string): Level {
    return Object.hasOwn(profiles, choice) ? (choice as Level) : levels[this.index]
  }
  sample(ms: number, moving: boolean) {
    if (!moving || ms <= 0 || ms > 300) {
      this.duration = this.frames = 0
      return
    }
    this.duration += ms
    this.frames++
    if (this.duration < 2200) return
    const fps = (this.frames * 1000) / this.duration
    this.frames = this.duration = 0
    this.good = fps > (this.mobile ? 45 : 56) ? this.good + 1 : 0
    if (fps < (this.mobile ? 27 : 43)) this.index = Math.max(0, this.index - 1)
    if (this.good >= 4) {
      this.index = Math.min(2, this.index + 1)
      this.good = 0
    }
  }
}
export const graphics = new AdaptiveQuality(
  typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches,
)
