export class Survival {
  warmth = 100
  satiety = 100
  stamina = 100
  tea = 0
  wet = false
  private damageTime = 0
  private delay = 0
  message = ''
  tell(text: string) {
    this.message = text
    this.delay = 4
  }
  drink() {
    if (!this.tea) return
    this.tea--
    this.warmth = Math.min(100, this.warmth + 34)
    this.tell('Горячий чай · Осталось ' + this.tea)
  }
  feed() {
    this.satiety = Math.min(100, this.satiety + 55)
  }
  soak() {
    this.wet = true
    this.warmth = Math.min(24, this.warmth)
    this.tell('Провалился! Сушись у огня или в будке')
  }
  step(dt: number, warm: boolean, run: boolean, storm: number) {
    this.delay -= dt
    if (this.delay <= 0) this.message = ''
    this.satiety = Math.max(0, this.satiety - dt * (run ? 0.23 : 0.12))
    this.stamina = Math.min(
      100,
      Math.max(0, this.stamina + dt * (run ? -12 : this.satiety ? 8 : 2)),
    )
    this.warmth = Math.min(
      100,
      Math.max(0, this.warmth + dt * (warm ? 6 : this.wet ? -1.35 : -0.21 - 0.48 * storm)),
    )
    if (warm && this.warmth > 55) this.wet = false
    if (this.warmth && this.satiety) this.damageTime = 0
    else this.damageTime += dt
    if (this.damageTime >= 6) {
      this.damageTime = 0
      return true
    }
    return false
  }
}
