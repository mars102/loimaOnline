import { worldSeconds } from '../stores/profile'
import { villagePresence } from './Nearby'
import { villageDogs } from '../world/village/Dogs'
import { residents } from '../world/village/Residents'
import { createPlayer } from '../entities/Player'
import { graphics, profiles } from './Graphics'
import { climate } from '../world/Weather'
import { weather } from '../world/Weather'
import { movement, silenceMovement, unlockMovement } from '../systems/MovementAudio'
import { createShopInterior } from '../world/village/ShopInterior'
import { Hunt, type Garment } from '../systems/Hunt'
import * as T from 'three'
import { isQuestEntrance } from '@loima/shared'
import { compact, setupControls } from './InputManager'
import { createForest } from '../world/forest/ForestScene'
import { drop, walkingHeight } from '../world/village/terrain'
import {
  renderer,
  resizeView,
  villageWeather,
  bazaar,
  scene,
  camera,
  shop,
  bank,
  hall,
  valid,
  updateSnow,
  drawMap,
  lane,
  distToRoad,
  school,
  monument,
  stopCenter,
  SoftwareRenderer,
} from '../world/village/VillageScene'
import { traffic } from '../world/village/Traffic'
import { useSession } from '../stores/session'
const session = useSession()
const hunt = new Hunt(true)
const player = createPlayer(scene, renderer instanceof SoftwareRenderer, () => {
  redraw = true
})
player.dress(hunt.worn)
const presence = villagePresence(scene)
const dogs = villageDogs(scene)
const villagers = residents(scene, renderer instanceof SoftwareRenderer)
const cars = traffic(scene, lane, renderer instanceof SoftwareRenderer, stopCenter)
if (renderer instanceof SoftwareRenderer) {
  const dynamic = new T.Group()
  scene.add(dynamic)
  dynamic.add(villagers.group, cars.group, dogs.group, presence.group)
  renderer.residents = dynamic
}
export function toggleCamera() {
  if (!session.riding) return
  session.thirdPerson = !session.thirdPerson
  redraw = true
}
export function dress(name: Garment) {
  if (!session.shopping || !session.marketOpen || !hunt.dress(name)) return false
  player.dress(hunt.worn)
  redraw = true
  return true
}
const storeDoor = shop.localToWorld(new T.Vector3(7.84, 0, 4.55))
function shopDistance() {
  return Math.hypot(camera.position.x - storeDoor.x, camera.position.z - storeDoor.z)
}
function refreshShop() {
  const busHint = cars.prompt(camera.position)
  if (busHint) {
    session.purchase = busHint
    return
  }
  if (bazaar.canHit(camera.position)) {
    session.purchase = 'F · Врезать Коле'
    return
  }
  if (bazaar.canShop(camera.position)) {
    session.purchase = 'F · Зимняя одежда'
    return
  }
  const distance = shopDistance()
  session.purchase = ''
  if (distance > 17 || session.shopping) return
  if (distance < 3.2) session.purchase = 'F · Войти в магазин'
  else if (hunt.inventory === 'bottle') session.purchase = '«Талка» в рюкзаке · Иди к остановке'
  else session.purchase = 'Лавка · К двери справа · ' + Math.round(distance) + ' м'
}
export function shopStock() {
  return {
    market: session.marketOpen,
    owned: [...hunt.owned],
    worn: [...hunt.worn],
    payout: hunt.payout,
    balance: hunt.balance,
    cans: hunt.cannedFood,
    item: hunt.inventory,
  }
}
export function purchase(product: 'can' | 'bottle' | 'sell') {
  if (!session.shopping || session.marketOpen) return false
  if (product === 'sell') return hunt.sell()
  return product === 'can' ? hunt.buyCan() : hunt.buy()
}
let interior: T.Scene | undefined
const outside = new T.Vector3()
function shopAction() {
  if (Math.abs(camera.position.x) < 0.94) {
    if (camera.position.z < 0.48) return 'F · Поговорить с Верой'
    if (camera.position.z > 2.17) return 'F · Выйти на улицу'
  }
  return 'Подойдите к Вере за прилавком'
}
export function closeCounter() {
  session.marketOpen = false
  session.shopping = false
  start()
}
function exitShop() {
  session.insideShop = false
  document.body.classList.remove('in-shop')
  keys.clear()
  camera.position.copy(outside)
  const dx = outside.x - stopCenter.x
  const dz = outside.z - stopCenter.z
  yaw = Math.atan2(dx, dz)
  pitch = Math.atan2(stopCenter.y + 1.35 - outside.y, Math.hypot(dx, dz))
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  redraw = true
  refreshShop()
}
export function huntAction() {
  if (!started || !active) return
  if (!inForest && !session.insideShop && (cars.riding || cars.prompt(camera.position))) {
    if (cars.riding) {
      if (!cars.leave(camera.position)) return
      camera.position.y = walkingHeight(camera.position.x, camera.position.z) + 1.69
      yaw = camera.rotation.y + Math.PI / 2
      pitch = 0
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    } else {
      if (!cars.board(camera.position)) return
      yaw = 0
      pitch = -0.09
      cars.rideView(camera, yaw, pitch)
    }
    document.body.classList.toggle('on-bus', cars.riding)
    groundY = 1.69
    vertical = 0
    keys.clear()
    refreshShop()
    redraw = true
    return
  }
  if (inForest) {
    forest.huntAction()
    updateForest(0, 0, 0)
  } else if (session.insideShop) {
    if (Math.abs(camera.position.x) >= 0.94) return
    if (camera.position.z > 2.17) exitShop()
    else if (camera.position.z < 0.48) {
      keys.clear()
      active = false
      drag = null
      document.exitPointerLock?.()
      session.shopping = true
    }
  } else if (bazaar.hit(camera.position)) {
    session.purchase = ''
    redraw = true
  } else if (bazaar.canShop(camera.position)) {
    keys.clear()
    active = false
    drag = null
    document.exitPointerLock?.()
    session.shopping = true
    session.marketOpen = true
  } else if (shopDistance() < 3.2) {
    interior ??= createShopInterior()
    outside.copy(camera.position)
    keys.clear()
    session.insideShop = true
    document.body.classList.add('in-shop')
    camera.position.set(0, 1.64, 1.96)
    yaw = 0
    pitch = -0.11
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    session.purchase = shopAction()
    redraw = true
  }
}
const $ = (id: string) => document.getElementById(id)!
const keys = new Set<string>()
let voiceUrl: string
export function configureAudio(url: string) {
  voiceUrl = url
}
let active = false,
  started = false,
  yaw = -0.48,
  pitch = -0.015,
  vertical = 0,
  groundY = 1.69,
  walk = 0,
  drag: { id: number; x: number; y: number } | null = null,
  last = performance.now(),
  mapTime = 0
const spawn = () => {
  camera.position.copy(shop.localToWorld(new T.Vector3(1.6, 1.69 + drop, 9.5)))
  yaw = shop.rotation.y + 0.08
  pitch = 0.083
  vertical = 0
  groundY = 1.69
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
let forest: ReturnType<typeof createForest>,
  inForest = false
function setForest(enabled: boolean) {
  silenceMovement()
  setZoom(false)
  session.riding = false
  session.thirdPerson = false
  inForest = enabled
  session.forest = enabled
  document.body.classList.remove('rescue')
  document.body.classList.toggle('forest', enabled)
  keys.clear()
  redraw = true
  if (enabled) {
    forest ??= createForest(renderer instanceof SoftwareRenderer, voiceUrl, hunt)
    session.purchase = ''
    forest.reset(camera)
    forest.scene.add(player.body)
    yaw = 0.52
    pitch = -0.39
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    updateForest(0, 0, 0)
  } else {
    session.huntLabel = ''
    aim(false)
    forest.stop()
    scene.add(player.body)
    session.canEquip = session.holdingAxe = false
    session.shooting = false
    session.carrying = session.celebrating = false
    document.body.classList.remove('shooting')
    document.body.classList.remove('indoors')
    stopView()
  }
}
function setZoom(on: boolean) {
  session.zoom = on
  camera.zoom = on ? 3.5 : 1
  camera.updateProjectionMatrix()
}
function updateForest(f: number, r: number, dt: number) {
  const state = forest.update(
    camera,
    yaw,
    pitch,
    f,
    r,
    dt,
    keys.delete('KeyE'),
    keys.has('ShiftLeft') ||
      keys.has('ShiftRight') ||
      Math.hypot(motion.forward, motion.right) > 0.9,
  )
  Object.assign(session, forest.options(camera.position))
  session.riding = !!forest.mount
  if (!session.riding && session.thirdPerson) {
    session.thirdPerson = false
    redraw = true
  }
  session.fishing = forest.fishing
  if (
    session.zoom &&
    (forest.fishing || forest.indoors || state.riding || forest.battle || forest.shooting)
  )
    setZoom(false)
  const life = forest.life
  session.warmth = Math.round(life.warmth)
  session.stamina = Math.round(life.stamina)
  session.satiety = Math.round(life.satiety)
  session.wet = life.wet
  session.tea = life.tea
  session.canTea = forest.canTea(camera.position)
  session.canCook = forest.canCook(camera.position) && !!(hunt.meat || hunt.fish)
  session.wood = forest.wood
  session.axe = forest.axe
  session.hasGun = forest.hasGun
  session.holdingAxe = forest.holdingAxe
  session.canEquip = forest.canEquip
  session.canBuild =
    !forest.plunging &&
    Math.hypot(camera.position.x + 39, camera.position.z + 52) > 20 &&
    !state.riding &&
    !forest.indoors &&
    !forest.battle &&
    forest.wood >= 3
  session.health = forest.health
  session.food = hunt.cannedFood
  session.huntLabel = forest.huntLabel
  if (!forest.shooting && session.aiming) aim(false)
  session.shooting = forest.shooting
  session.carrying = forest.carrying
  session.celebrating = forest.celebrating
  session.achievement = forest.achievement
  session.ammo = forest.ammo
  session.reloading = forest.reloading
  document.body.classList.toggle('rescue', forest.rescuing)
  document.body.classList.toggle('shooting', forest.shooting)
  document.body.classList.toggle('indoors', forest.indoors)
  yaw = state.yaw
  pitch = state.pitch
  session.near = state.near
  const label = state.label || (state.riding ? 'E · Слезть' : 'E · Сесть')
  const hint = state.hint || (state.near ? 'Мотособака · По тропе к будке' : 'Подойди к мотособаке')
  session.action = label
  session.hint = hint
}
// Keep audio playback in the original click/keyboard activation.
function refreshInventory() {
  session.balance = hunt.balance
  session.payout = hunt.payout
  session.worn = [...hunt.worn]
  session.owned = [...hunt.owned]
  session.supplies = [
    hunt.inventory === 'call' ? 'Манок' : hunt.inventory === 'bottle' ? 'Водка «Талка»' : '',
    hunt.meat ? 'Мясо × ' + hunt.meat : '',
    ...Object.entries(hunt.catchCounts).map(([name, n]) => (n ? name + ' × ' + n : '')),
    hunt.pelts ? 'Шкуры × ' + hunt.pelts : '',
    hunt.cannedFood ? 'Консервы × ' + hunt.cannedFood : '',
  ].filter(Boolean)
}
export function wear(name: Garment) {
  if (!session.bag || !hunt.owned.has(name) || !hunt.dress(name)) return
  player.dress(hunt.worn)
  refreshInventory()
  redraw = true
}
export function releaseControls() {
  keys.clear()
  drag = null
  document.exitPointerLock?.()
}
export function backpack(
  action: 'close' | 'tea' | 'cook' | 'zoom' | 'take' | 'build' | 'eat' | 'gun' | 'axe' = 'close',
) {
  if (!started || session.shopping || (inForest && forest.plunging)) return
  if (session.bag) {
    session.bag = false
    if (!inForest) {
      start()
      redraw = true
      return
    }
    if (action === 'tea') forest.drink()
    if (action === 'take') forest.takeTea(camera.position)
    if (action === 'cook') forest.cook(camera.position)
    if (action === 'zoom') {
      forest.pocket()
      setZoom(!session.zoom)
    }
    if (action === 'eat') forest.eat()
    if (action === 'gun' || action === 'axe') forest.equip(action)
    if (action === 'build' && session.canBuild) forest.build(camera, yaw)
    start()
    updateForest(0, 0, 0)
    redraw = true
  } else if (active && (!inForest || !forest.rescuing)) {
    session.bag = true
    refreshInventory()
    if (inForest) updateForest(0, 0, 0)
    active = false
    keys.clear()
    drag = null
    document.exitPointerLock?.()
  }
}
export function tow(board: boolean) {
  if (!active || !inForest) return
  forest.tow(camera.position, board)
  updateForest(0, 0, 0)
  redraw = true
}
export function interact() {
  if (!active || !inForest) return
  keys.add('KeyE')
  updateForest(0, 0, 0)
  redraw = true
}

export function weapon(action: 'pocket' | 'drop' | 'gun' | 'axe' | 'reload') {
  if (active && inForest && forest.fishing && action === 'drop') {
    forest.putGear()
    updateForest(0, 0, 0)
    return
  }
  if (!active || !inForest || !forest.canEquip) return
  if (action === 'reload') {
    if (!forest.shooting || forest.ammo === 2) return
    aim(false)
    forest.reload()
  } else if (action === 'gun' || action === 'axe') forest.equip(action)
  else if (action === 'drop' && forest.hasGun) forest.drop(camera)
  else if (action === 'drop') return
  else forest.pocket()
  updateForest(0, 0, 0)
  redraw = true
}
export function aim(value: boolean) {
  if (value && (!active || session.reloading || !session.shooting)) return
  session.aiming = value
  forest?.aim(value)
}
export function fire() {
  if (active && inForest && forest.shooting) forest.fire(camera)
}
export const replay = () => forest.replay()
export const leaveForest = () => setForest(false)
function stopView() {
  camera.position.copy(hall.localToWorld(new T.Vector3(-10.1, 1.69, 22.5)))
  yaw = hall.rotation.y
  pitch = 0.055
  vertical = 0
  groundY = 1.69
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
function streetView(right = false) {
  spawn()
  yaw = shop.rotation.y + ((right ? -1 : 1) * Math.PI) / 2
  pitch = right ? -0.085 : 0.03
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
$('streetView').onclick = () => streetView()
$('rightView').onclick = () => streetView(true)
const bankView = () => {
  camera.position.copy(bank.localToWorld(new T.Vector3(-3.2, 1.69, 22.5)))
  yaw = bank.rotation.y
  pitch = 0.004
  vertical = 0
  groundY = 1.69
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
$('bankView').onclick = bankView
$('schoolView').onclick = () => {
  camera.position.copy(school.localToWorld(new T.Vector3(0, 1.69, -20)))
  yaw = school.rotation.y + Math.PI
  pitch = 0.14
  vertical = 0
  groundY = 1.69
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
const memorialCenter = monument.getWorldPosition(new T.Vector3())
$('memorialView').onclick = () => {
  camera.position.copy(monument.localToWorld(new T.Vector3(2, 0, 8.5)))
  camera.position.y = walkingHeight(camera.position.x, camera.position.z) + 1.69
  yaw = shop.rotation.y + 0.12
  pitch = -0.06
  vertical = 0
  groundY = 1.69
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
function junctionView() {
  bankView()
  yaw = 2.43
  pitch = 0.015
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
$('junctionView').onclick = junctionView
function hollowView() {
  bankView()
  yaw = bank.rotation.y + Math.PI
  pitch = -0.045
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
}
$('hollowView').onclick = hollowView
// Every new walk begins facing the shop, including old bookmarked links.
spawn()
$('stopView').onclick = stopView
export function start() {
  started = true
  active = true
  $('intro').classList.add('hidden')
  $('about').classList.add('hidden')
  if (!matchMedia('(pointer:coarse)').matches) {
    try {
      const result = renderer.domElement.requestPointerLock?.()
      result?.catch?.(() => {})
    } catch {}
  }
}
$('resume').onclick = () => {
  if (started) start()
  else {
    $('about').classList.add('hidden')
    $('intro').classList.remove('hidden')
  }
}
$('info').onclick = () => {
  active = false
  keys.clear()
  document.exitPointerLock?.()
  $('about').classList.remove('hidden')
}
$('close').onclick = () => {
  $('about').classList.add('hidden')
  if (started) active = true
  else $('intro').classList.remove('hidden')
}
$('reset').onclick = () => {
  spawn()
  if (started) active = true
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {}
}
const canvas: HTMLCanvasElement = renderer.domElement
const motion = setupControls(keys)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    silenceMovement()
    cars.stop()
  } else if (started) unlockMovement()
})
window.addEventListener('pagehide', silenceMovement)
window.addEventListener('pagehide', cars.stop)
function resumeAudio() {
  if (started) unlockMovement()
}
document.addEventListener('pointerdown', resumeAudio, { passive: true })
document.addEventListener('keydown', resumeAudio)
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.code === 'F3') {
    e.preventDefault()
    if (!e.repeat) session.monitor = !session.monitor
    return
  }
  if (session.bag) {
    if (!e.repeat && (e.code === 'KeyI' || e.code === 'Escape')) backpack()
    return
  }
  if (inForest && active && e.code === 'KeyB' && !e.repeat) {
    forest.pocket()
    setZoom(!session.zoom)
    return
  }
  if (started && e.code === 'KeyI') {
    if (!e.repeat) backpack()
    return
  }
  if (session.shopping) {
    if (e.code === 'Escape' && !e.repeat) closeCounter()
    return
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault()
  if (e.code === 'Escape') {
    keys.clear()
  }
  if (session.insideShop && e.code === 'KeyQ') {
    exitShop()
    return
  }
  if (!session.insideShop && e.code === 'KeyM') $('mapToggle').click()
  if (started && $('about').classList.contains('hidden')) {
    active = true
    if (e.code === 'KeyV' && !e.repeat) toggleCamera()
    if (e.code === 'KeyL' && !e.repeat) session.torch = !session.torch
    if (inForest && (e.code === 'KeyT' || e.code === 'KeyX')) {
      if (!e.repeat) tow(e.code === 'KeyX')
      return
    }
    if (e.code === 'KeyF') {
      if (!e.repeat) huntAction()
      return
    }
    if (inForest && ['Digit1', 'Digit2', 'KeyR'].includes(e.code)) {
      if (!e.repeat) weapon(e.code === 'KeyR' ? 'reload' : e.code === 'Digit1' ? 'gun' : 'axe')
      return
    }
    if (inForest && (e.code === 'KeyH' || e.code === 'KeyG')) {
      if (!e.repeat) weapon(e.code === 'KeyH' ? 'pocket' : 'drop')
      return
    }
    if (e.code === 'Space' && session.shooting) {
      if (!e.repeat) fire()
      return
    }
    if (e.code === 'KeyE' && inForest) {
      if (!e.repeat) interact()
      return
    }
    if (!e.repeat) keys.add(e.code)
  }
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())
function look(dx: number, dy: number) {
  const sensitivity = compact.matches
    ? T.MathUtils.clamp(1.95 / Math.min(innerWidth, innerHeight), 0.0032, 0.0055)
    : 0.0023
  yaw -= dx * sensitivity * (session.aiming ? 0.29 : session.shooting ? 0.63 : 1)
  pitch = Math.max(
    -1.35,
    Math.min(
      1.35,
      pitch - dy * sensitivity * (session.aiming ? 0.29 : session.shooting ? 0.63 : 1),
    ),
  )
}
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === renderer.domElement && active) look(e.movementX, e.movementY)
})
canvas.addEventListener('contextmenu', (e) => {
  if (session.shooting) e.preventDefault()
})
window.addEventListener('pointerup', (e) => {
  if (e.button === 2) aim(false)
})
window.addEventListener('blur', () => aim(false))
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2 && session.shooting) {
    aim(true)
    return
  }
  if (!started || !$('about').classList.contains('hidden')) return
  if (drag && e.pointerType === 'touch') return
  if (e.pointerType === 'mouse' && e.button === 0 && document.pointerLockElement === canvas) fire()
  active = true
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  renderer.domElement.setPointerCapture?.(e.pointerId)
  if (e.pointerType === 'mouse' && !document.pointerLockElement) {
    try {
      renderer.domElement.requestPointerLock?.()?.catch?.(() => {})
    } catch {}
  }
})
canvas.addEventListener('pointermove', (e) => {
  if (drag && drag.id === e.pointerId && !document.pointerLockElement && active) {
    look(e.clientX - drag.x, e.clientY - drag.y)
    drag.x = e.clientX
    drag.y = e.clientY
  }
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(event, (e) => {
    if (drag?.id === (e as PointerEvent).pointerId) drag = null
  })
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement) {
    drag = null
    keys.clear()
  }
})
document.querySelectorAll<HTMLElement>('[data-key]').forEach((b) => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    keys.add(b.dataset.key!)
    active = true
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    b.addEventListener(ev, () => keys.delete(b.dataset.key!))
})
// Snowfall refreshes the resting outdoor view at a lower frame rate.
const lastView = new T.Matrix4()
let lastTorch = session.torch
let redraw = true
canvas.addEventListener('webglcontextrestored', () => {
  redraw = true
  if (renderer instanceof T.WebGLRenderer) renderer.shadowMap.needsUpdate = true
})
let quality = graphics.resolve(session.quality)
let statsSince = 0,
  rendered = 0,
  callbacks = 0
const labels = { low: 'Экономная', normal: 'Средняя', high: 'Высокая', ultra: 'Ультра' }
function frame(now: number) {
  requestAnimationFrame(frame)
  const ms = now - last
  const dt = Math.min(0.05, ms / 1000)
  const level = graphics.resolve(session.quality)
  climate.reach = profiles[level].reach
  climate.particles = profiles[level].flakes
  last = now
  if (quality !== level) {
    quality = level
    resizeView()
    redraw = true
  }
  if (lastTorch !== session.torch) {
    lastTorch = session.torch
    redraw = true
  }
  const shared = started && !inForest ? worldSeconds() : undefined
  weather(active && started ? dt : 0, session.period, session.forecast, session.torch, shared)
  if (active && started) {
    const { x: oldX, z: oldZ } = camera.position
    const wasForest = inForest
    const wasInside = inForest && forest.indoors
    let f =
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    let r = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0)
    f += motion.forward
    r += motion.right
    if (keys.has('ArrowLeft')) yaw += dt * 1.5
    if (keys.has('ArrowRight')) yaw -= dt * 1.5
    if (inForest) updateForest(f, r, dt)
    else if (!cars.riding) {
      const run = keys.has('ShiftLeft') || keys.has('ShiftRight')
      const speed = run ? 6.0 : 2.9
      if (f || r) {
        const len = Math.max(1, Math.hypot(f, r))
        f /= len
        r /= len
        const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * speed * dt,
          dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * speed * dt
        if (session.insideShop) {
          camera.position.x = T.MathUtils.clamp(camera.position.x + dx, -2.14, 2.14)
          camera.position.z = T.MathUtils.clamp(camera.position.z + dz, -0.57, 2.94)
        } else {
          if (
            valid(camera.position.x + dx, camera.position.z) &&
            !cars.blocks(camera.position.x + dx, camera.position.z)
          )
            camera.position.x += dx
          if (
            valid(camera.position.x, camera.position.z + dz) &&
            !cars.blocks(camera.position.x, camera.position.z + dz)
          )
            camera.position.z += dz
        }
        walk += dt * (run ? 16 : 9)
      } else walk = 0
      if (session.insideShop) {
        camera.position.y = 1.64 + Math.sin(walk) * 0.02
        camera.rotation.set(pitch, yaw, 0, 'YXZ')
        session.purchase = shopAction()
      } else if (keys.has('Space') && groundY <= 1.691) {
        vertical = 3.9
        keys.delete('Space')
      }
      if (!session.insideShop) {
        vertical -= 9.8 * dt
        groundY = Math.max(1.69, groundY + vertical * dt)
        if (groundY === 1.69) vertical = 0
        camera.position.y =
          walkingHeight(camera.position.x, camera.position.z) +
          groundY +
          (f || r ? Math.sin(walk) * 0.027 : 0)
        camera.rotation.set(pitch, yaw, 0, 'YXZ')
        const local = hall.worldToLocal(camera.position.clone())
        if (isQuestEntrance(local.x, local.z)) setForest(true)
      }
    }
    const distance = Math.hypot(camera.position.x - oldX, camera.position.z - oldZ)
    graphics.sample(ms, session.quality === 'auto' && !document.hidden && distance > 0.0001)
    if (wasForest !== inForest || (inForest && (wasInside !== forest.indoors || forest.rescuing))) {
      silenceMovement()
    } else if (inForest) {
      movement(
        dt,
        forest.passenger ? 0 : distance,
        forest.indoors ? 'wood' : 'snow',
        forest.engineSpeed,
        !forest.indoors,
      )
    } else {
      movement(
        dt,
        session.insideShop || groundY === 1.69 ? distance : 0,
        session.insideShop ? 'wood' : 'gravel',
        null,
      )
    }
  } else {
    graphics.sample(ms, false)
    silenceMovement()
  }
  if (!inForest && !session.insideShop && now - mapTime > 110) {
    mapTime = now
    refreshShop()
    if (!$('mapWrap').classList.contains('hidden')) drawMap(yaw)
    const x = camera.position.x,
      z = camera.position.z
    $('coords').textContent =
      (60.5494782 - z / 111200).toFixed(5) + '° N · ' + (48.8099753 + x / 54650).toFixed(5) + '° E'
    $('location').textContent =
      Math.hypot(x - school.position.x, z - school.position.z) < 21
        ? 'Школа · Центральная, 5'
        : Math.hypot(x - memorialCenter.x, z - memorialCenter.z) < 9
          ? 'Мемориал'
          : Math.hypot(x + 41.6, z + 2.8) < 27
            ? 'СберБанк'
            : Math.hypot(x - stopCenter.x, z - stopCenter.z) < 10
              ? 'Остановка'
              : Math.hypot(x - shop.position.x, z - shop.position.z) < 23
                ? 'Магазин-лавка'
                : distToRoad(x, z) < 13
                  ? 'Улица На Лальск'
                  : 'Центр Лоймы'
  }
  if (
    bazaar.update(
      now,
      camera.position,
      active && started && !inForest && !session.insideShop,
      renderer instanceof SoftwareRenderer,
    )
  ) {
    if (renderer instanceof SoftwareRenderer) renderer.invalidate()
    redraw = true
  }
  const villageActive = started && active && !inForest && !session.insideShop && !document.hidden
  if (presence.update(now, dt, started && !inForest && !session.insideShop && !cars.riding, camera))
    redraw = true
  if (villagers.update(now, camera, villageActive, cars.blocks, shared)) redraw = true
  if (cars.update(dt, camera, villagers.group, villageActive, shared)) redraw = true
  if (villageActive && cars.exitDue) huntAction()
  if (cars.riding) cars.rideView(camera, yaw, pitch)
  if (villageActive && dogs.update(dt, camera, cars.busPosition, cars.riding)) redraw = true
  camera.updateMatrix()
  if (
    (inForest &&
      active &&
      (renderer instanceof T.WebGLRenderer ||
        forest.indoors ||
        forest.shooting ||
        forest.battle ||
        forest.rescuing ||
        forest.burning ||
        forest.campfire)) ||
    (active && started && !inForest && !session.insideShop && updateSnow?.(now, camera.position)) ||
    redraw ||
    !lastView.equals(camera.matrix)
  ) {
    if (!inForest && !session.insideShop) villageWeather(camera)
    const view = player.view(
      camera,
      inForest && session.thirdPerson && !forest.firstPerson && !session.zoom ? forest : undefined,
    )
    renderer.render(
      session.insideShop && interior ? interior : inForest ? forest.scene : scene,
      view,
    )
    rendered++
    lastView.copy(camera.matrix)
    redraw = false
  }
  callbacks++
  if (!session.monitor || document.hidden || !active) {
    statsSince = now
    rendered = callbacks = 0
  } else if (now - statsSince >= 600) {
    const secs = (now - statsSince) / 1000
    const location = inForest
      ? forest.indoors
        ? 'Будка'
        : 'Лес'
      : session.insideShop
        ? 'Магазин'
        : 'Лойма'
    const info = renderer instanceof T.WebGLRenderer ? renderer.info : null
    session.metrics = [
      location + ' · ' + labels[quality] + ' · ' + canvas.width + '×' + canvas.height,
      Math.round(rendered / secs) + ' FPS · ' + ((secs * 1000) / callbacks).toFixed(1) + ' мс/цикл',
      ...(info
        ? [
            'Вызовы ' + info.render.calls + ' · △ ' + info.render.triangles.toLocaleString('ru'),
            'Текстуры ' + info.memory.textures + ' · Геометрии ' + info.memory.geometries,
          ]
        : ['Программная отрисовка']),
    ].join('\n')
    statsSince = now
    rendered = callbacks = 0
  }
}
let resizeFrame = 0
function scheduleResize() {
  drag = null
  cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(() => {
    resizeView()
    redraw = true
  })
}
window.addEventListener('resize', scheduleResize)
window.visualViewport?.addEventListener('resize', scheduleResize)
screen.orientation?.addEventListener('change', scheduleResize)
drawMap(yaw)
requestAnimationFrame(frame)
