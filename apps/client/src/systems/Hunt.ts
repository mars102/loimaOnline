export const bottlePrice = 350
const key = 'loima.hunt.v1'
type Item = 'empty' | 'bottle' | 'call'

export class Hunt {
  private item: Item = 'empty'
  private asked = false
  constructor() {
    try {
      const saved = localStorage.getItem(key)
      if (saved === 'bottle' || saved === 'call') this.item = saved
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  get inventory() {
    return this.item
  }
  get balance() {
    return this.item === 'empty' ? 500 : 500 - bottlePrice
  }
  get requested() {
    return this.asked
  }
  private save(item: Item) {
    this.item = item
    try {
      localStorage.setItem(key, item)
    } catch {
      /* Keep the item for this session. */
    }
  }
  buy() {
    if (this.item !== 'empty' || this.balance < bottlePrice) return false
    this.save('bottle')
    return true
  }
  ask() {
    if (this.item === 'call') return 'У тебя уже есть манок. Попробуй на улице!'
    this.asked = true
    return this.item === 'bottle'
      ? 'Вижу, «Талку» привёз. Меняемся?'
      : 'Привези «Талку» из лавки. Дам манок.'
  }
  trade() {
    if (!this.asked || this.item !== 'bottle') return false
    this.save('call')
    this.asked = false
    return true
  }
}

let audio: AudioContext | undefined
export function playCall() {
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  const now = ctx.currentTime
  for (const [factor, level] of [
    [1, 0.14],
    [2, 0.07],
    [3, 0.034],
  ]) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain()
    tone.frequency.setValueAtTime(136 * factor, now)
    tone.frequency.exponentialRampToValueAtTime(286 * factor, now + 0.39)
    tone.frequency.exponentialRampToValueAtTime(245 * factor, now + 0.85)
    tone.frequency.exponentialRampToValueAtTime(108 * factor, now + 1.29)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(level, now + 0.16)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.32)
    tone.connect(gain).connect(ctx.destination)
    tone.start(now)
    tone.stop(now + 1.35)
  }
}
