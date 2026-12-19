import { outdoorAudio } from './MovementAudio'
export const bottlePrice = 350
export const canPrice = 75
type Item = 'empty' | 'bottle' | 'call'

export class Hunt {
  private item: Item = 'empty'
  private cans = 0
  private eaten = 0
  private asked = false
  private persistent: boolean
  constructor(persistent = false) {
    this.persistent = persistent
    if (!persistent) return
    try {
      const data = JSON.parse(localStorage.getItem('loima.trip.v2') || 'null')
      if (
        data &&
        ['empty', 'bottle', 'call'].includes(data.item) &&
        Number.isInteger(data.cans) &&
        data.cans >= 0 &&
        data.cans <= 2 &&
        Number.isInteger(data.eaten) &&
        data.eaten >= 0 &&
        data.eaten <= data.cans
      ) {
        this.item = data.item
        this.cans = data.cans
        this.eaten = data.eaten
      }
    } catch {
      /* Storage optional. */
    }
  }
  private save() {
    if (!this.persistent) return
    try {
      localStorage.setItem(
        'loima.trip.v2',
        JSON.stringify({ item: this.item, cans: this.cans, eaten: this.eaten }),
      )
    } catch {
      /* Storage optional. */
    }
  }
  returnToVillage() {
    this.asked = false
    if (this.item !== 'call') return
    this.item = 'empty'
    this.cans = this.eaten = 0
    this.save()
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
    this.save()
    return true
  }
  buyCan() {
    // Reserve enough for the quest until the bottle is bought.
    if (this.balance < canPrice + (this.item === 'empty' ? bottlePrice : 0)) return false
    this.cans++
    this.save()
    return true
  }
  get requested() {
    return this.asked
  }
  buy() {
    if (this.item !== 'empty' || this.balance < bottlePrice) return false
    this.item = 'bottle'
    this.save()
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
    this.save()
    return true
  }
}

export function playCall() {
  const ctx = outdoorAudio()
  if (!ctx) return
  const now = ctx.currentTime + 0.015
  // Keep the higher harmonics audible on small speakers until the stag arrives.
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0, now)
  envelope.gain.linearRampToValueAtTime(0.85, now + 0.09)
  envelope.gain.linearRampToValueAtTime(1, now + 0.38)
  envelope.gain.linearRampToValueAtTime(0.78, now + 0.97)
  envelope.gain.linearRampToValueAtTime(0, now + 1.33)
  envelope.connect(ctx.destination)
  for (const [factor, level] of [
    [1, 0.28],
    [2, 0.24],
    [3, 0.16],
    [4, 0.08],
    [5, 0.04],
  ]) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain()
    gain.gain.value = level
    tone.frequency.setValueAtTime(162 * factor, now)
    for (const [at, hz] of [
      [0.28, 275],
      [0.43, 287],
      [0.56, 264],
      [0.67, 272],
      [0.8, 249],
      [0.92, 255],
      [1.13, 196],
      [1.33, 128],
    ]) {
      tone.frequency.exponentialRampToValueAtTime(hz * factor, now + at)
    }
    tone.connect(gain).connect(envelope)
    tone.start(now)
    tone.stop(now + 1.34)
  }
}
