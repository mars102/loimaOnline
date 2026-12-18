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
