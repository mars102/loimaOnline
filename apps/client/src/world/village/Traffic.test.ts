import { expect, test } from 'vitest'
import * as T from 'three'
import { traffic } from './Traffic'

test('cars yield on separate lanes, resume and pause outside the village', () => {
  const scene = new T.Scene()
  const lane = new T.CatmullRomCurve3([-150, 0, 150].map((x) => new T.Vector3(x, 0, 0)))
  const { group, blocks, update } = traffic(scene, lane, false)
  const [a, b] = group.children
  const camera = new T.PerspectiveCamera()
  camera.position.z = 1.63
  const people = new T.Group()
  const walker = new T.Group()
  walker.position.z = -1.63
  people.add(walker)
  for (let i = 0; i < 250; i++) update(0.05, camera, people, true)
  expect(a.position.x).toBeCloseTo(-3.1)
  expect(b.position.x).toBeCloseTo(3.1)
  expect(blocks(-3, 1.63)).toBe(true)
  expect(blocks(0, 1.63)).toBe(false)
  expect((scene.getObjectByName('Колея автомобилей') as T.InstancedMesh).count).toBeGreaterThan(0)
  walker.position.z = camera.position.z = 20
  const start = a.position.clone()
  update(0.05, camera, people, false)
  expect(a.position.equals(start)).toBe(true)
  for (let i = 0; i < 50; i++) update(0.05, camera, people, true)
  expect(a.position.x).toBeGreaterThan(0)
  expect(b.position.x).toBeLessThan(0)
})

test('bus stops twice, boards passengers, holds following traffic and closes before leaving', () => {
  const scene = new T.Scene()
  const lane = new T.CatmullRomCurve3([-150, 0, 150].map((x) => new T.Vector3(x, 0, 0)))
  const { group, update } = traffic(scene, lane, false, new T.Vector3(0, 0, -10))
  const [, wagon, bus] = group.children
  const door = bus.getObjectByName('Дверь ПАЗ')!
  const camera = new T.PerspectiveCamera()
  camera.position.z = -10
  const people = new T.Group()
  let visits = 0,
    open = false,
    exited = false,
    boarded = false
  for (let i = 0; i < 1600; i++) {
    const before = bus.position.x
    update(0.05, camera, people, true)
    if (door.position.z < 2.75) {
      if (!open) visits++
      expect(bus.position.x).toBeCloseTo(2.75, 2)
      expect(bus.position.x).toBe(before)
      expect(wagon.position.x - bus.position.x).toBeGreaterThan(6)
      exited ||= group.getObjectByName('Приехал в Лойму')!.visible
      boarded ||= !group.getObjectByName('На автобус')!.visible
      open = true
    } else open = false
  }
  expect(visits).toBe(2)
  expect(exited && boarded).toBe(true)
  expect(bus.position.x).toBeLessThan(0)
})
