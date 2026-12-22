import { test, expect } from 'vitest'
import { encounter } from './encounter.mjs'

function fixture() {
  const player = (id, x) => ({ id, x, z: -76, bites: 0, safe: 0, until: Infinity })
  const a = player('a', -3),
    b = player('b', 3)
  const room = {},
    kills = []
  const run = (now, me = a, input = {}) => encounter(room, [a, b], me, input, kills, now)
  return { a, b, room, kills, run }
}
test('two calls give one stag, an off-target shot scares it, then it pauses', () => {
  const { a, b, run } = fixture()
  const first = run(0, a, { call: { x: 6, z: -82, bearing: 0 } })
  expect(first.stag.visible).toBe(false)
  expect(run(5, b, { call: { x: -5, z: -82, bearing: 1 } }).stag.x).toBe(first.stag.x)
  const pose = run(1400, a).stag
  expect(pose.visible).toBe(true)
  expect(run(1400, b).stag).toEqual(pose)
  expect(run(1500, a, { shot: true }).stag.mode).toBe('flee')
  expect(run(3600, b).stag.mode).toBe('alert')
})
test('pack shares targets, ignores sheltered players and advances once per cleared wave', () => {
  const { a, b, run, kills } = fixture()
  kills.push({ id: 'Forest stag:0', x: 6, z: -83 })
  expect(run(0).wait).toBe(3)
  expect(run(2999, b).wolves).toHaveLength(0)
  const pack = run(3001).wolves
  expect(pack).toHaveLength(3)
  expect(pack.some((w) => w.attacking)).toBe(true)
  expect(pack.some((w) => !w.attacking)).toBe(true)
  expect(run(3001, b).wolves.map((w) => w.x)).toEqual(pack.map((w) => w.x))
  a.sheltered = true
  expect(run(3250, b).wolves.every((w) => w.attacking)).toBe(true)
  expect(run(3250, a)).toBeNull()
  for (let i = 0; i < 3; i++) kills.push({ id: 'Wolf:' + i })
  expect(run(3500, b).wave).toBe(2)
  expect(run(6600, b).wolves).toHaveLength(4)
  for (let i = 3; i < 7; i++) kills.push({ id: 'Wolf:' + i })
  expect(run(7000, b).wave).toBe(3)
  expect(run(10100, b).wolves).toHaveLength(5)
  for (let i = 7; i < 12; i++) kills.push({ id: 'Wolf:' + i })
  expect(run(10200, b)).toMatchObject({ wave: 4, wolves: [] })
})
test('a warned bite can miss and repeated snapshots never apply a second hit', () => {
  const { a, b, run, kills, room } = fixture()
  b.sheltered = true
  kills.push({ id: 'Forest stag:0', x: 6, z: -83 }, { id: 'Wolf:1' }, { id: 'Wolf:2' })
  run(0)
  run(3100)
  const wolf = room.encounter.wolves[0]
  wolf.x = a.x
  wolf.z = a.z + 1.9
  expect(run(3200).wolves[0].mode).toBe('windup')
  a.x -= 4
  expect(run(3700).bites).toBe(0)
  run(4600)
  a.x = wolf.x
  a.z = wolf.z - 1.8
  expect(run(4700).wolves[0].mode).toBe('windup')
  expect(run(5200).bites).toBe(1)
  expect(run(5200).bites).toBe(1)
})
