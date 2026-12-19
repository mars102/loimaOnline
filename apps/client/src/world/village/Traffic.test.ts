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
