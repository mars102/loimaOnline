import { readProgress, writeProgress } from '../stores/profile'
import { outdoorAudio } from './MovementAudio'
export const bottlePrice = 350
export const canPrice = 75
export const wardrobe = [
  { name: 'Варежки', price: 60 },
  { name: 'Носки', price: 40 },
  { name: 'Шуба', price: 150 },
] as const
export type Garment = (typeof wardrobe)[number]['name']
type Item = 'empty' | 'bottle' | 'call'

export const species = ['Окунь', 'Щука', 'Плотва', 'Лещ'] as const
export type Fish = (typeof species)[number]
export class Hunt {
  meat = 0
  pelts = 0
  catchCounts: Record<Fish, number> = { Окунь: 0, Щука: 0, Плотва: 0, Лещ: 0 }
  get fish() {
    return species.reduce((n, k) => n + this.catchCounts[k], 0)
  }
  readonly owned = new Set<Garment>()
  readonly worn = new Set<Garment>()
  dress(name: Garment) {
    const c = wardrobe.find((g) => g.name === name)
    if (!c) return false
    if (!this.owned.has(name)) {
      if (this.balance < c.price + (this.item === 'empty' ? bottlePrice : 0)) return false
      this.owned.add(name)
    }
    if (this.worn.has(name)) this.worn.delete(name)
    else this.worn.add(name)
    this.save()
    return true
  }
  private earnings = 0
  get payout() {
    return this.meat * 60 + this.pelts * 180 + this.fish * 90
  }
  sell() {
    if (!this.payout) return false
    this.earnings += this.payout
    this.meat = this.pelts = 0
    for (const k of species) this.catchCounts[k] = 0
    this.save()
    return true
  }
  collect(kind: 'fish' | 'meat' | 'pelt', fish: Fish = 'Окунь') {
    if (kind === 'fish') this.catchCounts[fish]++
    else {
      this.meat++
      if (kind === 'pelt') this.pelts++
    }
    this.save()
  }
  cook() {
    const fish = species.find((k) => this.catchCounts[k] > 0)
    if (fish) this.catchCounts[fish]--
    else if (this.meat) this.meat--
    else return false
    this.save()
    return true
  }
  private item: Item = 'empty'
  private cans = 0
  private eaten = 0
  private asked = false
  private persistent: boolean
  constructor(persistent = false) {
    this.persistent = persistent
    if (!persistent) return
    try {
      const data = JSON.parse(readProgress() || 'null')
      if (
        data &&
        ['empty', 'bottle', 'call'].includes(data.item) &&
        Number.isInteger(data.cans) &&
        data.cans >= 0 &&
        data.cans <= 99 &&
        Number.isInteger(data.eaten) &&
        data.eaten >= 0 &&
        data.eaten <= data.cans
      ) {
        if (data.catchCounts) {
          for (const k of species)
            if (Number.isSafeInteger(data.catchCounts[k]) && data.catchCounts[k] >= 0)
              this.catchCounts[k] = data.catchCounts[k]
        } else if (Number.isSafeInteger(data.fish) && data.fish > 0)
          this.catchCounts.Окунь = data.fish
        for (const key of ['meat', 'pelts', 'earnings'] as const)
          if (Number.isSafeInteger(data[key]) && data[key] >= 0) this[key] = data[key]
        for (const { name } of wardrobe) {
          if (!Array.isArray(data.owned) || !data.owned.includes(name)) continue
          this.owned.add(name)
          if (Array.isArray(data.worn) && data.worn.includes(name)) this.worn.add(name)
        }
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
      writeProgress(
        JSON.stringify({
          fish: this.fish,
          catchCounts: this.catchCounts,
          meat: this.meat,
          pelts: this.pelts,
          owned: [...this.owned],
          worn: [...this.worn],
          earnings: this.earnings,
          item: this.item,
          cans: this.cans,
          eaten: this.eaten,
        }),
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
    return (
      500 +
      this.earnings -
      wardrobe.reduce((sum, c) => sum + (this.owned.has(c.name) ? c.price : 0), 0) -
      this.cans * canPrice -
      (this.item === 'empty' ? 0 : bottlePrice)
    )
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
    if (this.cans >= 99 || this.balance < canPrice + (this.item === 'empty' ? bottlePrice : 0))
      return false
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
