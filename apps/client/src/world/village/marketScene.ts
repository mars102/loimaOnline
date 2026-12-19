import * as T from 'three'
import { model, winterPerson } from '../../entities/WinterPerson'
import { walkingHeight } from './terrain'
import type { VillageKit } from './types'

const names = ['Продавец', 'Коля', 'Жена Коли']
const lines = [
  [0, 0, 'Подходите! Варежки, носки шерстяные! Шубы примеряем!'],
  [5, 2, 'Коля, ну купи! Смотри, какая мягкая!'],
  [9, 1, 'Да не буду я тебе эту шубу покупать! Это ж подделка!'],
  [14, 0, 'Мужчина, да вы хоть потрогайте!'],
  [17.5, 2, 'Коля, ну купи… Я ж в ней до весны ходить буду!'],
  [22, 1, 'До весны? Да она до остановки облезет!'],
] as const

const purchaseLines = [
  [0, 1, 'Ай! Да понял я, понял!'],
  [1.9, 1, 'Ладно, беру светлую. Вот деньги.'],
  [4.9, 0, 'Спасибо! Носите на здоровье!'],
  [7.6, 2, 'Коля, ну какая же она тёплая!'],
  [10.5, 1, 'Только до остановки давай пешком. На автобус уже не хватит.'],
] as const

export function marketScene(stall: T.Group, sign: VillageKit['sign']) {
  const front = new T.Group()
  front.rotation.y = Math.PI / 2
  stall.add(front)
  sign('ЗИМНЯЯ ОДЕЖДА', 4.4, 0.48, 0, 2.38, 1.8, front, '#852c26', '#fff2c6')
  const goods = model(front)
  const cream = 0xf5dfbd,
    dark = 0x39271f
  goods.add(dark, -1.55, 2.12, 0.33, 1.32, 0.022, 0.022, 0, true)
  const lightCoat = model(front)
  for (const [i, tone] of [0x895335, 0xd1a365, 0x563832].entries()) {
    const garment = i === 1 ? lightCoat : goods
    const x = -2.4 + i * 0.83
    goods.add(dark, x, 2.05, 0.33, 0.014, 0.1, 0.014, 0, true)
    garment.add(tone, x, 1.46, 0.33, 0.3, 0.62, 0.2)
    garment.add(tone, x, 1.09, 0.33, 0.31, 0.29, 0.2)
    for (const s of [-1, 1]) {
      garment.add(tone, x + s * 0.29, 1.55, 0.36, 0.115, 0.39, 0.122, s * 0.18)
      garment.add(cream, x + s * 0.105, 1.89, 0.48, 0.104, 0.216, 0.083, -s * 0.53)
    }
    for (let j = 0; j < 3; j++) garment.add(dark, x, 1.62 - j * 0.16, 0.53, 0.024, 0.024, 0.018)
  }
  lightCoat.finish()
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.695,
      m = [0xa82d30, 0x324b6a, 0x467463, 0xb07439][i % 4]
    for (const s of [-1, 1]) {
      const u = x + s * 0.112
      goods.add(m, u, 1.045, 1.34, 0.097, 0.155, 0.058)
      if (i < 4) goods.add(m, u + s * 0.078, 1.06, 1.38, 0.034, 0.074, 0.035, -s * 0.48)
      else goods.add(m, u, 0.966, 1.41, 0.09, 0.06, 0.126)
      goods.add(cream, u, i < 4 ? 0.946 : 1.168, 1.34, 0.093, 0.032, 0.06, 0, true)
    }
  }
  goods.finish()
  for (const [i, label] of ['Шубы', 'Варежки', 'Носки'].entries())
    sign(label, 1.38, 0.31, (i - 1) * 1.84, 0.805, 1.65, front)
  const actors = [
    [1.5, 0.1, -0.28, 0xb37935, 0x243b51],
    [-2.45, 2.62, 1.43, 0x304665, 0x27232a],
    [-1.28, 2.26, -1.35, 0x9e3933, cream],
  ].map(([x, z, yaw, coat, hat], i) => {
    const pos = front.localToWorld(new T.Vector3(x, 0, z))
    return winterPerson(
      front,
      names[i],
      i,
      coat,
      hat,
      x,
      walkingHeight(pos.x, pos.z) - pos.y,
      z,
      yaw,
    )
  })
  const [, kolya, wife] = actors
  const kolyaPos = kolya.body.getWorldPosition(new T.Vector3())
  const payment = model(front)
  payment.add(0x86b084, 0, 0, 0, 0.108, 0.006, 0.052, 0, true)
  payment.finish()
  payment.node.visible = false
  const fur = model(wife.body)
  fur.node.name = 'Светлая шуба'
  fur.add(0xd1a365, 0, 0.99, 0, 0.305, 0.47, 0.215)
  fur.add(0xd1a365, 0, 0.714, 0, 0.328, 0.25, 0.235)
  for (const s of [-1, 1]) {
    fur.add(cream, s * 0.105, 1.32, 0.16, 0.101, 0.17, 0.086, -s * 0.55)
    fur.add(cream, s * 0.29, 0.864, 0.02, 0.113, 0.063, 0.12)
  }
  for (const y of [0.72, 0.88, 1.04]) fur.add(dark, 0, y, 0.225, 0.02, 0.02, 0.02)
  fur.finish()
  fur.node.visible = false
  let hitAt: number | undefined
  function canHit(p: T.Vector3) {
    return hitAt === undefined && Math.hypot(p.x - kolyaPos.x, p.z - kolyaPos.z) < 2.1
  }
  function hit(p: T.Vector3) {
    if (!canHit(p)) return false
    hitAt = performance.now()
    current = -1
    return true
  }
  function purchase(time: number) {
    const recoil = Math.sin(Math.PI * T.MathUtils.clamp(time / 0.54, 0, 1))
    kolya.body.rotation.z = 0.19 * recoil
    kolya.head.rotation.x = -0.36 * recoil
    const turn = T.MathUtils.smoothstep(time, 1.5, 2.4) - T.MathUtils.smoothstep(time, 5, 6)
    kolya.body.rotation.y = kolya.yaw + 0.78 * turn
    if (turn > 0) kolya.arm.rotation.x = -1.24 * turn
    payment.node.visible = time >= 2.2 && time < 4.9
    const pass = T.MathUtils.smoothstep(time, 2.2, 3.55)
    payment.node.position.set(-2.2 + 0.22 * pass, 1.24 - 0.32 * pass, 2.04 - 0.62 * pass)
    if (time >= 4.9 && !fur.node.visible) {
      lightCoat.node.visible = false
      fur.node.visible = true
      wife.body.traverse((o) => {
        if (o instanceof T.Mesh && o.material.color.getHex() === 0x9e3933)
          o.material = new T.MeshStandardMaterial({
            color: 0xd1a365,
            emissive: 0xd1a365,
            emissiveIntensity: 0.23,
          })
      })
      return true
    }
    return false
  }
  // Walk together to the open side of the stop without entering the quest trigger.
  const routes = [kolya, wife].map((actor, i) => {
    const from = actor.body.getWorldPosition(new T.Vector3())
    const path = new T.CatmullRomCurve3([
      from,
      new T.Vector3(-18 - i * 0.88, 0, 2.4 - i * 0.72),
      new T.Vector3(-13.2 - i * 0.94, 0, -0.7 - i * 0.56),
      new T.Vector3(-12.25 - i * 1.04, 0, -2.61),
    ])
    return { actor, path, phase: i * 0.7 }
  })
  const foot = new T.Vector3(),
    tangent = new T.Vector3()
  const frontYaw = new T.Euler().setFromQuaternion(
    front.getWorldQuaternion(new T.Quaternion()),
    'YXZ',
  ).y
  let arrived = false
  let lastWalkFrame = -Infinity
  function leave(seconds: number) {
    const t = T.MathUtils.clamp((seconds - 0.45) / 11.5, 0, 1)
    for (const { actor, path, phase } of routes) {
      const { body, arm, legs, yaw } = actor
      path.getPointAt(t, foot)
      path.getTangentAt(t, tangent)
      const heading = Math.atan2(tangent.x, tangent.z) - frontYaw
      const delta = heading - yaw
      body.rotation.y =
        yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * T.MathUtils.smoothstep(seconds, 0, 0.5)
      const stride = Math.min(1, t * 12) * Math.min(1, (1 - t) * 12)
      const swing = Math.sin(t * 84 + phase) * stride
      legs[0].rotation.x = 0.34 * swing
      legs[1].rotation.x = -0.34 * swing
      arm.rotation.x = -0.09 + 0.28 * swing
      foot.y = walkingHeight(foot.x, foot.z) + 0.032 * Math.abs(swing)
      body.position.copy(front.worldToLocal(foot))
    }
    arrived = t === 1
  }
  const center = front.localToWorld(new T.Vector3(0, 0, 2))
  const caption = document.getElementById('marketSpeech')!
  let start = -1,
    current = -1,
    voice: SpeechSynthesisUtterance | undefined
  function update(now: number, p: T.Vector3, enabled: boolean, software = false) {
    if (arrived) return false
    const nearby = enabled && Math.hypot(p.x - center.x, p.z - center.z) < 10
    if (!nearby && start < 0 && hitAt === undefined) return false
    if (!nearby) start = -1
    else if (start < 0) start = now
    const time = Math.max(0, now - (hitAt ?? start)) / 1000
    // The fallback rebuilds all cached geometry whenever an actor moves.
    if (software && hitAt !== undefined && time >= 15 && now - lastWalkFrame < 180) return false
    const dialogue = hitAt === undefined ? lines : purchaseLines
    const finish = hitAt === undefined ? 26 : 15
    const index = nearby
      ? dialogue.findIndex(([t], i) => time >= t && time < (dialogue[i + 1]?.[0] ?? finish))
      : -1
    if (index !== current) {
      current = index
      if (voice) {
        speechSynthesis.cancel()
        voice = undefined
      }
      caption.textContent = ''
      if (index >= 0) {
        const [, speaker, text] = dialogue[index]
        caption.textContent = names[speaker] + ' — ' + text
        if (
          typeof speechSynthesis !== 'undefined' &&
          typeof SpeechSynthesisUtterance !== 'undefined'
        ) {
          voice = new SpeechSynthesisUtterance(text)
          voice.lang = 'ru-RU'
          voice.pitch = [1, 0.77, 1.25][speaker]
          voice.rate = 1.07
          speechSynthesis.speak(voice)
        }
      }
    }
    for (const [i, { head, arm }] of actors.entries()) {
      const talks = index >= 0 && dialogue[index][1] === i
      arm.rotation.x = talks ? -0.96 + 0.23 * Math.sin(time * 6) : -0.09
      head.rotation.x = talks ? 0.1 * Math.sin(time * 5) : 0
      head.rotation.y = talks && i === 1 ? 0.26 * Math.sin(time * 7) : 0
    }
    const changed = hitAt !== undefined && purchase(time)
    if (hitAt !== undefined && time >= finish) {
      lastWalkFrame = now
      leave(time - finish)
      return true
    }
    return changed
  }
  const local = new T.Vector3()
  function canShop(p: T.Vector3) {
    front.worldToLocal(local.copy(p))
    return local.z > 1.5 && local.z < 4.8 && local.x > -0.45 && local.x < 3.3
  }
  return { update, canHit, hit, canShop }
}
