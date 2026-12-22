import { forestStartZ } from '@loima/shared'
import { createPack } from './Pack'
import { createCamp } from './Camp'
import { Scene, Group, Vector3 } from 'three'
import { Hunt } from '../../systems/Hunt'
import { afterEach, expect, it, vi } from 'vitest'
import { PerspectiveCamera } from 'three'
import { trail } from '@loima/shared'
import { createForest } from './ForestScene'

afterEach(() => vi.unstubAllGlobals())

function forestFixture() {
  const play = vi.fn(async () => {})
  const pause = vi.fn()
  vi.stubGlobal(
    'Audio',
    class {
      play = play
      pause = pause
    },
  )
  const context = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'createRadialGradient' ? () => ({ addColorStop: vi.fn() }) : () => undefined,
    },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const hunt = new Hunt()
  const forest = createForest(false, 'test.wav', hunt)
  const camera = new PerspectiveCamera()
  const p = camera.position
  forest.reset(camera)
  return { forest, camera, p, play, pause, hunt }
}
it('blocks remounting until the cub has been dragged off the trail', () => {
  const { forest, camera, p } = forestFixture()
  let driving = true
  const step = (action = false) =>
    forest.update(camera, driving ? Math.atan2(p.x - trail(p.z - 1), 1) : 0, 0, 1, 0, 0.02, action)
  let state = step(true)
  for (let i = 0; i < 1300 && state.riding; i++) state = step()
  driving = false
  expect(p.z).toBeLessThan(-60)
  expect(state.hint).toContain('Медвежонок')
  expect(forest.scene.getObjectByName('Брызги на мотособаке')?.visible).toBe(true)
  expect(forest.engineSpeed).toBeNull()
  for (let i = 0; i < 43; i++) step()
  expect(p.y).toBeLessThan(0.8)
  expect(step(true).riding).toBe(false)
  for (let i = 0; i < 64; i++) step()
  expect(p.y).toBeCloseTo(1.69)
  expect(step(true).riding).toBe(false)
  expect(forest.engineSpeed).toBeNull()
  const cub = forest.scene.getObjectByName('Медвежонок')!
  for (let i = 0; i < 60; i++) {
    state = step()
    if (state.label === 'E · Оттащить') break
  }
  expect(state.label).toBe('E · Оттащить')
  expect(step(true).riding).toBe(false)
  for (let i = 0; i < 72; i++) expect(step(true).riding).toBe(false)
  expect(Math.abs(cub.position.x - trail(cub.position.z))).toBeGreaterThan(2)
  expect(step(true).riding).toBe(true)
  for (let i = 0; i < 35; i++) expect(step().riding).toBe(true)
})
it('drives the trail, plays the greeting and returns via the rear door', () => {
  const { forest, camera, p, play, pause, hunt } = forestFixture()
  let state = forest.update(camera, 0, 0, 0, 0, 0, true)
  expect(state.riding).toBe(true)
  for (let i = 0; i < 2600 && p.z > -78; i++) {
    state = forest.update(camera, Math.atan2(p.x - trail(p.z - 1), 1), 0, 0.65, 0, 0.02, false)
  }
  expect(forestStartZ - p.z).toBeGreaterThan(245)
  expect(p.z).toBeLessThan(-77)
  state = forest.update(camera, state.yaw, 0, 0, 0, 0, true)
  for (let i = 0; i < 90 && state.label !== 'E · Войти'; i++)
    state = forest.update(camera, state.yaw, 0, 1, 0, 0.02, false)
  const parked = p.clone()
  forest.update(camera, 0, 0, 0, 0, 0, true)
  expect(forest.indoors).toBe(true)
  expect(play).toHaveBeenCalledOnce()
  forest.huntAction()
  expect(hunt.inventory).toBe('empty')
  expect(forest.summoned).toBe(false)
  expect(forest.update(camera, 0, 0, 0, 0, 0, false).hint).toContain('лавки')
  forest.update(camera, 0, 0, 0, 0, 9, false)
  for (let i = 0; i < 60 && forest.indoors; i++)
    forest.update(camera, Math.PI, 0, 1, 0, 0.02, false)
  expect(forest.indoors).toBe(false)
  expect(p.equals(parked)).toBe(true)
  expect(pause).toHaveBeenCalledOnce()
})

it('carries one gun, hits cans, reloads and awards the stag achievement', () => {
  const context = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'createRadialGradient' ? () => ({ addColorStop: vi.fn() }) : () => undefined,
    },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  vi.stubGlobal(
    'Audio',
    class {
      pause = vi.fn()
      play = vi.fn(async () => {})
    },
  )
  const hunt = new Hunt()
  const forest = createForest(false, 'test.wav', hunt)
  const camera = new PerspectiveCamera(70, 1.5, 0.08, 570)
  forest.reset(camera)
  camera.position.set(trail(-82) - 11, 1.69, -84)
  const start = camera.position.clone()
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
  })
  const tick = (yaw: number, pitch: number, action = false) =>
    forest.update(camera, yaw, pitch, 0, 0, 0.55, action)
  expect(tick(0, 0).label).toContain('Взять ружьё')
  tick(0, 0, true)
  expect(forest.shooting).toBe(true)
  tick(0.42, 0.2)
  forest.fire(camera)
  expect(tick(0, 0).hint).toContain('0 / 7')
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.61
    const y = (i % 2 ? 1.95 : 1.15) - camera.position.y
    const yaw = -Math.atan2(x, 7.13),
      pitch = Math.atan2(y, Math.hypot(x, 7.13))
    tick(yaw, pitch)
    forest.fire(camera)
    forest.fire(camera)
    const result = tick(yaw, pitch)
    if (i % 2 === 0) {
      expect(forest.reloading).toBe(false)
      tick(yaw, pitch)
      forest.fire(camera)
      expect(forest.ammo).toBe(0)
      forest.reload()
      tick(yaw, pitch)
      expect(forest.reloading).toBe(true)
      expect(forest.ammo).toBe(0)
      forest.fire(camera)
      for (let j = 0; j < 3; j++) tick(yaw, pitch)
      expect(forest.reloading).toBe(false)
      expect(forest.ammo).toBe(2)
    }
    if (i === 6) expect(result.hint).toBe('Все сбиты! · Выстрелов 8')
  }
  for (let i = 0; i < 8; i++) tick(0, 0)
  expect(tick(0, 0).hint).toContain('0 / 7')
  forest.update(camera, 0, 0, 0, -1, 0.23, false)
  expect(camera.position.x).toBeLessThan(start.x)
  forest.pocket()
  expect(forest.shooting).toBe(false)
  forest.fire(camera)
  expect(forest.ammo).toBe(2)
  forest.pocket()
  forest.drop(camera)
  expect(forest.carrying).toBe(false)
  expect(tick(0, 0).label).toContain('Подобрать')
  tick(0, 0, true)
  expect(forest.shooting).toBe(true)
  const stag = forest.scene.getObjectByName('Forest stag')!
  expect(stag.visible).toBe(false)
  forest.huntAction()
  expect(forest.summoned).toBe(false)
  expect(hunt.buy()).toBe(true)
  expect(hunt.balance).toBe(150)
  expect(hunt.buy()).toBe(false)
  expect(hunt.trade()).toBe(false)
  forest.huntAction()
  expect(forest.summoned).toBe(false)
  expect(forest.huntLabel).toBe('')
  camera.position.set(trail(-82), 1.69, -81)
  tick(0, 0, true)
  expect(forest.indoors).toBe(true)
  forest.huntAction()
  expect(forest.huntLabel).toContain('Отдать')
  forest.huntAction()
  expect(hunt.inventory).toBe('call')
  expect(forest.huntLabel).toBe('')
  expect(forest.summoned).toBe(false)
  tick(0, 0, true)
  const rng = vi.spyOn(Math, 'random').mockReturnValueOnce(0)
  forest.huntAction()
  rng.mockRestore()
  expect(forest.summoned).toBe(true)
  expect(stag.visible).toBe(false)
  forest.pocket()
  tick(0, 0)
  tick(0, 0)
  tick(0, 0)
  expect(stag.visible).toBe(true)
  camera.position.set(stag.position.x, 1.69, stag.position.z + 2.5)
  camera.lookAt(stag.position.x, 1.25, stag.position.z)
  forest.fire(camera)
  expect(forest.celebrating).toBe(true)
  expect(forest.battle).toBe(true)
  for (let i = 0; i < 7; i++) tick(0, 0)
  const wolves = forest.scene.children.filter((c) => c.name === 'Wolf' && c.visible)
  expect(wolves).toHaveLength(3)
  wolves[0].position.copy(camera.position)
  wolves[0].position.y = 0.2
  wolves[0].position.z -= 2
  camera.lookAt(wolves[0].position.x, 1, wolves[0].position.z)
  forest.fire(camera)
  expect(wolves[0].visible).toBe(true)
  expect(wolves[0].userData.dead).toBe(true)
  tick(0, 0)
  tick(0, 0)
  expect(wolves[0].rotation.z).toBeGreaterThan(1.4)
  expect(forest.scene.getObjectByName('Blood on snow')?.visible).toBe(true)
  expect(storage.get('loima.achievement.stag')).toBe('1')
  expect(createForest(false, 'test.wav').achievement).toBe(true)
})

it('ends after three waves or sends Лёха to rescue the player', () => {
  const scene = new Scene()
  const pack = createPack(scene, 0, () => true)
  const p = new Vector3(0, 1.69, -75)
  pack.start()
  for (const count of [3, 4, 5]) {
    pack.update(p, 3.1)
    expect(pack.targets).toHaveLength(count)
    for (const wolf of pack.targets) expect(pack.hit(wolf.children[0])).toBe(true)
    pack.update(p, 0.05)
  }
  expect(pack.active).toBe(false)
  expect(
    scene.children.filter((o) => o.name === 'Wolf' && o.visible && o.userData.dead),
  ).toHaveLength(12)
  expect(pack.hint(p, 0)).toContain('отбиты')
  pack.reset()
  pack.start()
  for (let i = 0; i < 500 && !pack.rescuing; i++) pack.update(p, 0.05)
  expect(pack.rescuing).toBe(true)
  expect(scene.getObjectByName('Лёха')?.visible).toBe(true)
  for (let i = 0; i < 100; i++) pack.update(p, 0.05)
  expect(pack.targets).toHaveLength(0)
  expect(
    scene.children.filter((o) => o.name === 'Wolf' && o.visible && o.userData.dead),
  ).toHaveLength(3)
  expect(pack.hint(p, 0)).toContain('устал')
  expect(pack.speaking).toBe(true)
  expect(scene.getObjectByName('Лёха')?.getObjectByName('Лицо Лёхи')).toBeDefined()
  for (let i = 0; i < 100; i++) pack.update(p, 0.05)
  expect(scene.getObjectByName('Лёха')?.visible).toBe(false)
})
it('uses one log per tree and three per campfire, disables the damaged bike', () => {
  const scene = new Scene(),
    bike = new Group()
  const camp = createCamp(
    scene,
    bike,
    0,
    [4, 8, 12, 16, 20, 24].map((x) => ({ x, z: 10, size: 1 })),
    () => true,
  )
  const p = new Vector3(3, 1.69, -80)
  expect(camp.interact(p)).toBe(true)
  expect(camp.axe).toBe(true)
  for (const x of [4, 8, 12]) {
    expect(camp.build(p, 0)).toBe(false)
    p.set(x, 1.69, 11)
    expect(camp.interact(p)).toBe(true)
    expect(camp.interact(p)).toBe(false)
  }
  expect(camp.wood).toBe(3)
  expect(camp.build(p, 0)).toBe(true)
  expect(camp.wood).toBe(0)
  expect(camp.campfire).toBe(true)
  for (const x of [16, 20, 24]) {
    p.set(x, 1.69, 11)
    expect(camp.interact(p)).toBe(true)
  }
  expect(camp.build(new Vector3(12, 1.69, 11), 0)).toBe(false)
  expect(camp.wood).toBe(3)
  expect(camp.build(p, 0)).toBe(true)
  expect(camp.count).toBe(2)
  camp.hitBike(p)
  expect(camp.broken).toBe(true)
  expect(camp.burning).toBe(false)
  camp.hitBike(p)
  expect(camp.burning).toBe(true)
  camp.reset()
  expect(camp.broken || camp.burning || camp.campfire || camp.axe).toBe(false)
})

it('ignores legacy purchases, preserves an untraded bottle and resets a finished exchange', () => {
  const old = new Map([
    ['loima.hunt.v1', 'call'],
    ['loima.cans.v1', '2'],
    ['loima.eaten.v1', '2'],
    ['loima.achievement.stag', '1'],
  ])
  vi.stubGlobal('localStorage', { getItem: (key: string) => old.get(key) })
  const hunt = new Hunt()
  expect(hunt.inventory).toBe('empty')
  expect(hunt.balance).toBe(500)
  hunt.ask()
  expect(hunt.trade()).toBe(false)
  expect(hunt.buyCan()).toBe(true)
  expect(hunt.eat()).toBe(true)
  expect(hunt.balance).toBe(425)
  expect(hunt.buy()).toBe(true)
  expect(hunt.trade()).toBe(false)
  hunt.ask()
  hunt.returnToVillage()
  expect(hunt.inventory).toBe('bottle')
  expect(hunt.balance).toBe(75)
  expect(hunt.trade()).toBe(false)
  hunt.ask()
  expect(hunt.trade()).toBe(true)
  expect(hunt.inventory).toBe('call')
  expect(hunt.buy()).toBe(false)
  hunt.returnToVillage()
  expect(hunt.inventory).toBe('empty')
  expect(hunt.balance).toBe(500)
  expect(hunt.cannedFood).toBe(0)
  expect(hunt.buy()).toBe(true)
  expect(old.get('loima.achievement.stag')).toBe('1')
})

it('sheds snow on the moving rider and clears it on reset', () => {
  const { forest, camera } = forestFixture()
  const powder = forest.scene.getObjectByName('Falling snow')!
  expect(powder.visible).toBe(false)
  forest.update(camera, 0, 0, 0, 0, 0, true)
  let hit = false
  for (let i = 0; i < 60; i++) {
    const state = forest.update(camera, 0, 0, 1, 0, 0.02, false)
    if (powder.visible && Math.abs(camera.rotation.z) > 0.03) {
      expect(state.riding).toBe(true)
      expect(state.yaw).toBe(0)
      hit = true
      break
    }
  }
  expect(hit).toBe(true)
  forest.reset(camera)
  expect(powder.visible).toBe(false)
})

it('leaves blood after running over a hare and clears it on reset', () => {
  const { forest, camera } = forestFixture()
  const spots = forest.scene.getObjectByName('Брызги на мотособаке')!
  const hare = forest.scene.getObjectByName('Hare')!
  forest.update(camera, 0, 0, 0, 0, 0, true)
  spots.parent!.position.set(hare.position.x, 0, hare.position.z + 1)
  camera.position.copy(spots.parent!.position)
  for (let i = 0; i < 65; i++) forest.update(camera, 0, 0, 1, 0, 0.02, false)
  expect(hare.userData.dead).toBe(true)
  expect(spots.visible).toBe(true)
  expect(forest.scene.getObjectByName('Blood on snow')?.visible).toBe(true)
  forest.reset(camera)
  expect(spots.visible).toBe(false)
  expect(hare.userData.dead).toBe(false)
})

it('renders the range and its shotgun together all the way from the cabin', () => {
  const { forest, camera } = forestFixture()
  const range = forest.scene.getObjectByName('Тир')!
  const gun = forest.scene.getObjectByName('Ружьё на поляне')!
  for (const x of [-3, -4, -5, -7, -9]) {
    camera.position.set(x, 1.69, -82)
    forest.update(camera, 0, 0, 0, 0, 0.02, false)
    expect(range.visible).toBe(true)
    expect(gun.visible).toBe(true)
  }
  camera.position.set(0, 1.69, forestStartZ)
  forest.update(camera, 0, 0, 0, 0, 0.02, false)
  expect(range.visible).toBe(false)
  expect(gun.visible).toBe(false)
})

it('falls into the den and fights the adult without a weapon', () => {
  const { forest, camera, p } = forestFixture()
  const den = forest.scene.getObjectByName('Берлога')!
  p.copy(den.position).setY(1.69)
  const step = (action = false) => forest.update(camera, 0, 0, 0, 0, 0.05, action)
  expect(step().hint).toContain('провалился')
  for (let i = 0; i < 12; i++) step()
  expect(p.y).toBeLessThan(1.2)
  for (let i = 0; i < 65; i++) step()
  expect(forest.health).toBeLessThan(100)
  expect(step().label).toContain('Удар')
  for (let i = 0; i < 75; i++) step(i % 11 === 0)
  expect(forest.battle).toBe(false)
  expect(step().hint).toContain('повержен')
  forest.reset(camera)
  p.copy(den.position).setY(1.69)
  for (let i = 0; i < 200; i++) step()
  expect(forest.health).toBe(100)
  expect(forest.battle).toBe(false)
  expect(p.z).toBeCloseTo(-79.4)
})

it('restores purchases but requires the trade before unlocking the call', () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, v: string) => data.set(k, v),
  })
  const trip = new Hunt(true)
  trip.buyCan()
  trip.buy()
  const restored = new Hunt(true)
  expect(restored.inventory).toBe('bottle')
  expect(restored.cannedFood).toBe(1)
  restored.ask()
  restored.trade()
  expect(new Hunt(true).inventory).toBe('call')
  restored.returnToVillage()
  expect(new Hunt(true).inventory).toBe('empty')
})

it('allows the double barrel to end the den encounter without triggering the wolf waves', () => {
  const { forest, camera, p } = forestFixture()
  p.set(trail(-82) - 11, 1.69, -84)
  forest.update(camera, 0, 0, 0, 0, 0.02, true)
  expect(forest.shooting).toBe(true)
  p.copy(forest.scene.getObjectByName('Берлога')!.position)
  const tick = () => forest.update(camera, 0, -0.12, 0, 0, 0.05, false)
  for (let i = 0; i < 64; i++) tick()
  const adult = forest.scene.getObjectByName('Медведь')!
  for (let shot = 0; shot < 2; shot++) {
    camera.lookAt(adult.position)
    forest.fire(camera)
    for (let i = 0; i < 12; i++) tick()
  }
  expect(tick().hint).toContain('повержен')
  expect(forest.battle).toBe(false)
})

it('flushes birds on the first stretch of trail with perched birds in sight', () => {
  const { forest, camera, p } = forestFixture()
  const birds = forest.scene.children.filter((o) => o.name === 'Partridge')
  let airborne = false,
    perched = false
  for (let i = 0; i < 60; i++) {
    const z = forestStartZ - i * 0.4
    p.set(trail(z), 1.69, z)
    forest.update(camera, 0, 0, 0, 0, 0.05, false)
    if (birds.some((b) => b.visible && b.position.y > 1.5)) airborne = true
    if (
      forest.scene.children.some(
        (b) =>
          ['Crow', 'Grouse'].includes(b.name) &&
          b.visible &&
          Math.abs(b.position.x - trail(b.position.z)) < 5 &&
          b.position.distanceTo(p) < 14,
      )
    )
      perched = true
  }
  expect(airborne).toBe(true)
  expect(perched).toBe(true)
})

it('flushes flocks on both sides of the cabin away from the trail', () => {
  const { forest, camera, p } = forestFixture()
  for (const x of [6, -7]) {
    p.set(x, 1.69, x > 0 ? -78 : -75)
    for (let i = 0; i < 12; i++) forest.update(camera, 0, 0, 0, 0, 0.05, false)
    expect(
      forest.scene.children.filter(
        (b) =>
          b.name === 'Partridge' && b.visible && b.position.y > 1 && b.position.distanceTo(p) < 6,
      ).length,
    ).toBeGreaterThanOrEqual(2)
  }
})

it('throws powder behind a moving sled and clears it after stopping', () => {
  const { forest, camera } = forestFixture()
  const spray = forest.scene.getObjectByName('Снежный шлейф')!
  expect(spray.visible).toBe(false)
  forest.update(camera, 0, 0, 0, 0, 0.03, true)
  for (let i = 0; i < 15; i++) forest.update(camera, 0, 0, 1, 0, 0.03, false)
  expect(spray.visible).toBe(true)
  for (let i = 0; i < 60; i++) forest.update(camera, 0, 0, 0, 0, 0.04, false)
  expect(spray.visible).toBe(false)
  expect(forest.scene.children.some((o) => o.name === 'Подлесок' && o.visible)).toBe(true)
})

it('lights the snow at night and hides the aurora during storms', async () => {
  const { weather } = await import('../Weather')
  const { forest, camera } = forestFixture()
  const visible = (name: string) => forest.scene.getObjectByName(name)!.visible
  function tick(time: string, forecast: string) {
    weather(0, time, forecast, false)
    forest.update(camera, 0, 0, 0, 0, 0.01, false)
  }
  tick('night', 'clear')
  expect(visible('Северное сияние')).toBe(true)
  expect(visible('Свет из окна')).toBe(true)
  tick('night', 'storm')
  expect(visible('Северное сияние')).toBe(false)
  expect(visible('Свет из окна')).toBe(true)
  tick('day', 'clear')
  expect(visible('Свет из окна')).toBe(false)
})

it('drills and catches a fish, then sells it once in the village', () => {
  const { forest, camera, p, hunt } = forestFixture()
  p.set(-24, 1.69, -52)
  const step = (action = false) => forest.update(camera, 1.57, -0.5, 0, 0, 0.05, action)
  expect(step().label).toContain('Взять бур')
  expect(step(true).label).toContain('Бурить')
  step(true)
  for (let n = 0; n < 35; n++) step()
  expect(step().label).toContain('Положить бур')
  step(true)
  expect(step().label).toContain('Взять удочку')
  expect(step(true).label).toContain('Закинуть')
  step(true)
  expect(step(true).hint).toContain('Сорвалась')
  expect(hunt.fish).toBe(0)
  step(true)
  for (let n = 0; n < 110; n++) if (step().label?.includes('Подсечь')) break
  step(true)
  expect(hunt.fish).toBe(0)
  for (let i = 0; i < 16; i++) step()
  expect(step().label).toContain('В рюкзак')
  step(true)
  expect(hunt.fish).toBe(1)
  forest.stop()
  const cash = hunt.balance
  expect(hunt.sell()).toBe(true)
  expect(hunt.sell()).toBe(false)
  expect(hunt.balance).toBe(cash + 90)
})

it('breaks weak ice, gets wet and recovers with tea and shelter', () => {
  const { forest, camera, p } = forestFixture()
  forest.takeTea(p)
  expect(forest.life.tea).toBe(3)
  p.set(-36, 1.69, -55)
  const tick = () => forest.update(camera, 0, 0, 0, 0, 0.05, false)
  for (let n = 0; n < 25; n++) tick()
  expect(p.y).toBeLessThan(0.5)
  for (let n = 0; n < 40; n++) tick()
  expect(forest.life.wet).toBe(true)
  expect(p.x).toBeCloseTo(-22)
  forest.life.drink()
  expect(forest.life.tea).toBe(2)
  expect(forest.life.warmth).toBeGreaterThan(50)
  p.set(trail(-82), 1.69, -81)
  forest.update(camera, 0, 0, 0, 0, 0.05, true)
  for (let n = 0; n < 10; n++) tick()
  expect(forest.life.wet).toBe(false)
})

it('harvests a fallen animal only once and cooks the meat', () => {
  const { forest, camera, p, hunt } = forestFixture()
  const fox = forest.scene.getObjectByName('Лиса')!
  p.copy(fox.position).setY(1.69)
  fox.userData.dead = true
  const step = (action = false) => forest.update(camera, 0, 0, 0, 0, 0.05, action)
  expect(step().label).toContain('Разделать')
  step(true)
  step(true)
  expect([hunt.meat, hunt.pelts]).toEqual([1, 1])
  expect(hunt.cook()).toBe(true)
  expect(hunt.cook()).toBe(false)
})

it('hits the skinned moose through the shotgun ray', () => {
  const { forest, camera, p } = forestFixture()
  p.set(trail(-82) - 11, 1.69, -84)
  forest.update(camera, 0, 0, 0, 0, 0.02, true)
  const bull = forest.scene.getObjectByName('Лось')!
  p.copy(bull.position).add(new Vector3(0, 1.69, 2.4))
  forest.update(camera, 0, 0, 0, 0, 0, false)
  camera.lookAt(bull.position.clone().add(new Vector3(0, 1.22, 0)))
  forest.fire(camera)
  expect(bull.userData.dead).toBe(true)
})

it('resets the nod after a missed bite and lets the player put down the rod', () => {
  const { forest, camera, p, hunt } = forestFixture()
  p.set(-24, 1.69, -52)
  const tick = (e = false) => forest.update(camera, Math.PI / 2, -0.55, 0, 0, 0.05, e)
  tick(true)
  tick(true)
  for (let n = 0; n < 35; n++) tick()
  tick(true)
  tick(true)
  expect(forest.fishing).toBe('Удочка')
  tick(true)
  const tip = forest.scene.getObjectByName('Кивок')!
  const quiet = tip.position.y
  for (let i = 0; i < 110; i++) if (tick().label?.includes('Подсечь')) break
  expect(tip.position.y).toBeLessThan(quiet)
  for (let i = 0; i < 40; i++) tick()
  expect(hunt.fish).toBe(0)
  expect(tick().label).toContain('Закинуть')
  forest.putGear()
  expect(forest.fishing).toBe('')
  expect(tick().label).toContain('Взять удочку')
  forest.reset(camera)
  expect(forest.scene.getObjectByName('Рыболовная лунка')).toBeUndefined()
})

it('tosses a catch, animates it and collects it only once', () => {
  const { forest, camera, p, hunt } = forestFixture()
  p.set(-24, 1.69, -52)
  const tick = (e = false) => forest.update(camera, Math.PI / 2, -0.55, 0, 0, 0.05, e)
  tick(true)
  tick(true)
  for (let n = 0; n < 35; n++) tick()
  tick(true)
  tick(true)
  tick(true)
  for (let n = 0; n < 110; n++) if (tick().label?.includes('Подсечь')) break
  tick(true)
  for (let n = 0; n < 16; n++) tick()
  const kind = tick().hint!.split(' · ')[0] as keyof typeof hunt.catchCounts
  forest.putGear()
  expect(forest.fishing).toBe('Удочка')
  const item = forest.scene.getObjectByName('Рыба на льду')!
  const heights = []
  for (let n = 0; n < 40; n++) {
    tick()
    if (n > 10) heights.push(item.position.y)
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.09)
  expect(hunt.fish).toBe(0)
  forest.putGear()
  expect(tick().label).toContain('Подобрать')
  tick(true)
  tick(true)
  expect(hunt.catchCounts[kind]).toBe(1)
  expect(hunt.fish).toBe(1)
  expect(forest.scene.getObjectByName('Рыба на льду')).toBeUndefined()
})
it('restores different species and migrates legacy perch counts', () => {
  let data = JSON.stringify({ item: 'empty', fish: 2, cans: 0, eaten: 0 })
  vi.stubGlobal('localStorage', {
    getItem: () => data,
    setItem: (_: string, s: string) => (data = s),
  })
  const hunt = new Hunt(true)
  hunt.collect('fish', 'Щука')
  hunt.collect('fish', 'Лещ')
  hunt.collect('fish', 'Плотва')
  const loaded = new Hunt(true)
  expect(loaded.catchCounts).toEqual({ Окунь: 2, Щука: 1, Лещ: 1, Плотва: 1 })
  expect(loaded.cook()).toBe(true)
  expect(loaded.payout).toBe(360)
  loaded.sell()
  expect(new Hunt(true).fish).toBe(0)
})

it('seats a passenger without giving them the throttle', () => {
  const { forest, camera, p } = forestFixture()
  const step = (action = false) => forest.update(camera, 0, 0, 1, 1, 0.03, action)
  expect(forest.options(p).canSit).toBe(false)
  forest.tow(p, false)
  expect(forest.options(p).canSit).toBe(true)
  forest.tow(p, true)
  step()
  const seat = p.clone()
  step()
  expect(forest.passenger).toBe(true)
  expect(p.distanceTo(seat)).toBe(0)
  expect(forest.options(p).hitch).toBe('')
  step(true)
  expect(forest.mount).toBeUndefined()
  forest.tow(p, false)
  expect(forest.options(p).canSit).toBe(false)
})

it('warms a waiting player under the shelter without blocking the trail', () => {
  const { forest, camera, p } = forestFixture()
  const step = () => forest.update(camera, 0, 0, 0, 0, 0.05, false)
  for (let i = 0; i < 180; i++) step()
  const cold = forest.life.warmth
  p.set(-4, 1.69, forestStartZ)
  expect(step().hint).toContain('навесом')
  for (let i = 0; i < 30; i++) step()
  expect(forest.life.warmth).toBeGreaterThan(cold)
  expect(forest.scene.getObjectByName('Навес у начала тропы')).toBeTruthy()
})
