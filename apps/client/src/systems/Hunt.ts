export const bottlePrice = 350
export const canPrice = 75
type Item = 'empty' | 'bottle' | 'call'

export class Hunt {
  private item: Item = 'empty'
  private cans = 0
  private eaten = 0
  private asked = false
  // The village and forest share one trip. Only achievements survive a new walk.
  returnToVillage() {
    this.asked = false
    if (this.item !== 'call') return
    this.item = 'empty'
    this.cans = this.eaten = 0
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
    return true
  }
  buyCan() {
    // Reserve enough for the quest until the bottle is bought.
    if (this.balance < canPrice + (this.item === 'empty' ? bottlePrice : 0)) return false
    this.cans++
    return true
  }
  get requested() {
    return this.asked
  }
  buy() {
    if (this.item !== 'empty' || this.balance < bottlePrice) return false
    this.item = 'bottle'
    return true
  }
  ask() {
    if (this.item === 'call') return 'У тебя уже есть манок. Попробуй на улице!'
    this.asked = this.item === 'bottle'
    return this.item === 'bottle'
      ? 'Вижу, «Талку» привёз. Меняемся?'
      : 'Привези «Талку» из лавки. Дам манок.'
  }
  trade() {
    if (!this.asked || this.item !== 'bottle') return false
    this.item = 'call'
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
