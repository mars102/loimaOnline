import { test, expect } from 'vitest'
import { createServer } from 'node:http'
import { profiles } from './api.mjs'

test('two hunters share deaths, one atomic reward survives retries and room changes', async () => {
  const server = createServer(profiles(':memory:'))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    async function client(name) {
      let cookie = ''
      const post = (route, input = {}) =>
        globalThis.fetch('http://127.0.0.1:' + server.address().port + '/api/' + route, {
          method: 'POST',
          headers: { 'X-Loima': '1', 'Content-Type': 'application/json', cookie },
          body: JSON.stringify(input),
        })
      const res = await post('register', { name, data: { trip: null, stag: false } })
      cookie = res.headers.get('set-cookie').split(';')[0]
      return post
    }
    const a = await client('Первый'),
      b = await client('Второй')
    const point = { room: 'village', x: 9, z: -74, yaw: 0 }
    const { epoch } = await (await a('forest', point)).json()
    const fox = { id: 'Лиса:0', x: 9, z: -74 }
    const sync = { ...point, epoch }
    await a('forest', { ...sync, live: [{ ...fox, y: 0, yaw: 1 }] })
    const seen = await (await b('forest', sync)).json()
    expect(seen.players[0].name).toBe('Первый')
    expect(seen.poses[0].id).toBe(fox.id)
    expect(await (await b('nearby', point)).json()).toEqual([])
    await Promise.all([
      a('forest', { ...sync, dead: [fox] }),
      b('forest', { ...sync, dead: [fox] }),
    ])
    const claim = { room: 'village', epoch, animal: fox.id, rev: 0 }
    expect((await a('harvest', { ...claim, rev: 1 })).status).toBe(412)
    await b('forest', { ...sync, x: 50 })
    expect((await b('harvest', claim)).status).toBe(403)
    await b('forest', sync)
    const both = await Promise.all([a('harvest', claim), b('harvest', claim)])
    expect(both.map((r) => r.status).sort()).toEqual([200, 409])
    const winner = both[0].ok ? a : b
    expect((await winner('harvest', claim)).status).toBe(200)
    expect((await winner('harvest', { ...claim, rev: 1 })).status).toBe(409)
    const data = await Promise.all(
      [a, b].map(async (p) => (await (await p('me')).json()).data.trip),
    )
    expect(data.filter(Boolean)).toEqual([expect.objectContaining({ meat: 1, pelts: 1 })])
    expect((await (await b('forest', { ...sync, dead: [fox] })).json()).kills).toEqual([
      { ...fox, taken: 1 },
    ])
    expect(await (await b('forest', { ...sync, revision: 2 })).json()).toMatchObject({
      revision: 2,
      kills: [],
    })
    const bird = { ...fox, id: 'Crow:0' }
    expect(await (await b('forest', { ...sync, revision: 2, dead: [bird] })).json()).toMatchObject({
      revision: 3,
    })
    const loser = winner === a ? b : a
    expect((await loser('harvest', { ...claim, animal: bird.id })).status).toBe(200)
    expect(await (await loser('me')).json()).toMatchObject({ data: { trip: { meat: 1 } } })
    expect((await (await loser('me')).json()).data.trip.pelts).toBeUndefined()
    const other = await (await a('createRoom', { name: 'Другая', private: true })).json()
    expect((await (await a('forest', { ...point, room: other.id })).json()).kills).toEqual([])
    expect((await a('harvest', claim)).status).toBe(403)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('only the driver moves the rig and an occupied sled stays attached', async () => {
  const server = createServer(profiles(':memory:'))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    async function client(name) {
      let cookie = ''
      const post = (route, input = {}) =>
        globalThis.fetch('http://127.0.0.1:' + server.address().port + '/api/' + route, {
          method: 'POST',
          headers: { 'X-Loima': '1', 'Content-Type': 'application/json', cookie },
          body: JSON.stringify(input),
        })
      const res = await post('register', { name, data: { trip: null, stag: false } })
      cookie = res.headers.get('set-cookie').split(';')[0]
      return post
    }
    const a = await client('Первый'),
      b = await client('Второй')

    const point = { room: 'village', x: 0, z: 170, yaw: 0 }
    const poll = async (post, data = {}) =>
      await (await post('forest', { ...point, ...data })).json()
    const initial = await poll(b)
    const event = { shot: true, shotId: 2, fire: { x: 1, z: 171 }, heard: initial.heard }
    expect((await poll(a, event)).reports).toEqual([])
    await poll(a, event)
    const other = await poll(b, { heard: initial.heard })
    expect(other.reports).toHaveLength(1)
    expect(other.fires).toEqual([event.fire])
    expect((await poll(b, { heard: other.heard })).reports).toEqual([])
    const late = await poll(await client('Поздний'))
    expect(late.fires).toEqual([event.fire])
    expect(late.reports).toEqual([])
    const sync = async (post, command, z = 168) =>
      (
        await (
          await post('forest', {
            room: 'village',
            x: 0,
            z: 170,
            yaw: 0,
            vehicle: { x: 0, z, yaw: 0, speed: 0, command },
          })
        ).json()
      ).vehicle
    expect((await sync(b, 'sit')).seat).toBeNull()
    expect((await sync(a, 'attach')).attached).toBe(true)
    expect((await sync(a, 'drive')).seat).toBe('drive')
    expect((await sync(b, 'drive')).seat).toBeNull()
    expect((await sync(b, 'sit')).seat).toBe('sit')
    expect((await sync(a, 'detach')).error).toBeTruthy()
    expect((await sync(b, undefined, 167.5)).z).toBe(168)
    expect((await sync(a, undefined, 167.5)).sz).toBeCloseTo(170.15)
    expect((await sync(b, 'leave')).seat).toBeNull()
    await sync(a, 'leave', 167.5)
    expect((await sync(b, 'detach')).attached).toBe(false)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
