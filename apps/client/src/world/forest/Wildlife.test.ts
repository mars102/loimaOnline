import { trail } from '@loima/shared'
import { expect, it } from 'vitest'
import { Box3, Scene, Vector3, InstancedMesh } from 'three'
import { createWildlife } from './Wildlife'
import { forestImpacts } from './Impacts'

it('drops birds from snowy perches and keeps all four species on the ground until reset', () => {
  const scene = new Scene()
  const trees = [
    { x: 4, z: -7, size: 1 },
    { x: -4, z: -18, size: 1 },
  ]
  const ground = () => 0.22
  const animals = createWildlife(scene, trees, ground)
  const p = new Vector3(0, 1.69, -13)
  const crow = scene.getObjectByName('Crow')!
  const start = crow.position.y
  animals.shot(p, trees[0])
  animals.update(p, 0.3)
  expect(crow.position.y).toBeGreaterThan(start)
  expect(animals.branches[0].branch.children[1].visible).toBe(false)
  for (const name of ['Hare', 'Squirrel', 'Crow', 'Grouse']) {
    const root = scene.getObjectByName(name)!
    const extent = () => new Box3().setFromObject(root).getSize(new Vector3()).length()
    expect(extent()).toBeLessThan(1.7)
    expect(animals.targets).toContain(root)
    expect(animals.hit(root.children[1], new Vector3(0, 0, -1))).toBe(true)
    expect(animals.hit(root, new Vector3())).toBe(false)
    for (let i = 0; i < 50; i++) animals.update(p, 0.04)
    expect(animals.targets).not.toContain(root)
    expect(root.visible).toBe(true)
    expect(extent()).toBeLessThan(1.7)
    expect(root.position.y).toBeGreaterThan(0.22)
    expect(root.position.y).toBeLessThan(0.36)
  }
  animals.reset()
  expect(animals.targets).toContain(crow)
  expect(crow.position.y).toBeCloseTo(start)
})
it('snow clears and blood settles on the snow surface until reset', () => {
  const scene = new Scene()
  const impacts = forestImpacts(scene, () => 0.15, false)
  impacts.snow({ x: 1, z: 1, size: 1 }, 1.6)
  impacts.blood(new Vector3(1, 2.6, 1), new Vector3(0, 0, 1))
  const snow = scene.getObjectByName('Falling snow')!
  const spray = scene.getObjectByName('Blood spray')!
  const stains = scene.getObjectByName('Blood on snow') as InstancedMesh
  for (let i = 0; i < 9; i++) impacts.update(0.04)
  expect(snow.visible && spray.visible).toBe(true)
  for (let i = 0; i < 65; i++) impacts.update(0.04)
  expect(snow.visible || spray.visible).toBe(false)
  expect(stains.count).toBe(12)
  impacts.reset()
  expect(stains.count).toBe(0)
})

it('spreads ground animals across both sides of the forest away from the track', () => {
  const scene = new Scene()
  createWildlife(scene, [], () => 0)
  const animals = scene.children.filter((m) => ['Hare', 'Squirrel'].includes(m.name))
  const offsets = animals.map((m) => m.position.x - trail(m.position.z))
  expect(Math.min(...offsets.map(Math.abs))).toBeGreaterThan(4)
  expect(Math.min(...offsets)).toBeLessThan(-25)
  expect(Math.max(...offsets)).toBeGreaterThan(25)
})

it('flushes partridges from the snow and lands them elsewhere', () => {
  const scene = new Scene()
  let bursts = 0
  const wildlife = createWildlife(
    scene,
    [],
    () => 0,
    () => bursts++,
  )
  const bird = scene.getObjectByName('Partridge')!
  const holes = scene.getObjectByName('Лунки куропаток') as InstancedMesh
  const initial = holes.count
  expect(initial).toBeGreaterThan(0)
  expect(bird.visible).toBe(false)
  const start = bird.position.clone()
  wildlife.update(start, 0.04)
  wildlife.update(start, 1)
  expect(bursts).toBeGreaterThan(0)
  expect(bird.visible).toBe(true)
  expect(bird.position.y).toBeGreaterThan(1)
  for (let i = 0; i < 80; i++) wildlife.update(start, 0.05)
  expect(bird.visible).toBe(false)
  expect(holes.count).toBeGreaterThan(initial)
  expect(bird.position.y).toBeLessThan(0)
  expect(bird.position.distanceTo(start)).toBeGreaterThan(10)
  wildlife.reset()
  expect(bird.position.distanceTo(start)).toBeLessThan(0.01)
  wildlife.shot(start)
  wildlife.update(start.clone().addScalar(7), 0.5)
  expect(bird.position.y).toBeGreaterThan(1)
})
it('flees from the player, pauses, and leaves pellets in the snow', () => {
  const scene = new Scene()
  const wildlife = createWildlife(scene, [], () => 0)
  const hare = scene.getObjectByName('Hare')!
  const start = hare.position.clone()
  const p = start.clone()
  p.x += 2
  for (let i = 0; i < 15; i++) wildlife.update(p, 0.05)
  expect(hare.position.x).toBeLessThan(start.x)
  let stopped = false
  for (let i = 0; i < 160; i++) {
    const before = hare.position.clone()
    wildlife.update(p, 0.05)
    if (before.equals(hare.position)) stopped = true
  }
  expect(stopped).toBe(true)
  expect((scene.getObjectByName('Animal droppings') as InstancedMesh).count).toBeGreaterThan(0)
})
