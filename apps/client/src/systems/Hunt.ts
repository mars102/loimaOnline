export const bottlePrice = 350
export const canPrice = 75
const cansKey = 'loima.cans.v1'
const key = 'loima.hunt.v1'
type Item = 'empty' | 'bottle' | 'call'

export class Hunt {
  private item: Item = 'empty'
  private cans = 0
  private eaten = 0
  private asked = false
  constructor() {
    try {
      const count = Number(localStorage.getItem(cansKey))
      if (Number.isInteger(count) && count > 0 && count <= 2) this.cans = count
      const used = Number(localStorage.getItem('loima.eaten.v1'))
      if (Number.isInteger(used) && used > 0 && used <= this.cans) this.eaten = used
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
    return 500 - this.cans * canPrice - (this.item === 'empty' ? 0 : bottlePrice)
  }
  get cannedFood() {
    return this.cans - this.eaten
  }
  eat() {
    if (!this.cannedFood) return false
    this.eaten++
    try {
      localStorage.setItem('loima.eaten.v1', String(this.eaten))
    } catch {
      /* Session only. */
    }
    return true
  }
  buyCan() {
    // Reserve enough for the quest until the bottle is bought.
    if (this.balance < canPrice + (this.item === 'empty' ? bottlePrice : 0)) return false
    this.cans++
    try {
      localStorage.setItem(cansKey, String(this.cans))
    } catch {
      /* Keep the purchase in memory when storage is disabled. */
    }
    return true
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
