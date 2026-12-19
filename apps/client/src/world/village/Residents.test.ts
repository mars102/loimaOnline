import { expect, test } from 'vitest'
import * as T from 'three'
import { residents, routes } from './Residents'

test('villagers pause for the player, resume, and stay put outside the village', () => {
  const camera = new T.PerspectiveCamera()
  const { group, update } = residents(new T.Scene(), false)
  expect(group.children).toHaveLength(6)
  const nina = group.children[0]
  const start = nina.position.clone()
  camera.position.set(start.x + 0.25, 1.69, start.z + 0.6)
  update(0, camera, true)
  update(100, camera, true)
  expect(nina.position.x).toBe(start.x)
  camera.position.set(0, 1.69, 18)
  update(200, camera, true)
  expect(nina.position.x).toBeGreaterThan(start.x)
  const before = nina.position.clone()
  expect(update(300, camera, false)).toBe(false)
  update(20000, camera, true)
  expect(nina.position.distanceTo(before)).toBeLessThan(0.03)
})

test('all six walking routes reach their stops and loop', () => {
  const camera = new T.PerspectiveCamera()
  camera.position.set(90, 1.69, 90)
  const { group, update } = residents(new T.Scene(), true)
  const visited = routes.map(() => 0)
  for (let t = 0; t <= 170000; t += 160) {
    update(t, camera, true)
    group.children.forEach(({ position: p }, i) => {
      const route = routes[i]
      if (visited[i] === route.length) return
      const [x, z] = route[(visited[i] + 1) % route.length]
      if (Math.hypot(x - p.x, z - p.z) < 0.001) visited[i]++
    })
  }
  routes.forEach((route, i) => expect(visited[i]).toBe(route.length))
})

test('pedestrians stay at street level outside the memorial even when off screen', () => {
  const camera = new T.PerspectiveCamera()
  camera.position.set(90, 1.69, 90)
  const { group, update } = residents(new T.Scene(), false)
  let crossings = 0
  for (let t = 0; t <= 90000; t += 150) {
    update(t, camera, true)
    for (const person of group.children) {
      const { x, y, z } = person.position
      if (Math.hypot(x + 7.8, z - 5.25) < 0.3 || Math.hypot(x - 40.5, z + 10.5) < 0.3) {
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThan(0.06)
        crossings++
      }
    }
  }
  expect(crossings).toBeGreaterThan(0)
})
