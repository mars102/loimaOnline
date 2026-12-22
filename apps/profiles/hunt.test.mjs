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

test('forest resets after the last departure and phones stay scoped to the room', async () => {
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

    const point = { room: 'village', x: 0, z: 168, yaw: 0 }
    const post = async (user, route, params = {}) => {
      const r = await user(route, { ...point, ...params })
      expect(r.status).toBe(200)
      return r.json()
    }
    const forest = await post(a, 'forest', { vehicle: { command: 'drive' } })
    await post(b, 'forest', {
      epoch: forest.epoch,
      fire: { x: 1, z: 168 },
      dead: [{ id: 'Лиса:0', x: 0, z: 168 }],
    })
    const { self, people } = await post(b, 'phone')
    expect(people).toEqual([{ name: 'Первый', driver: true, forest: true, id: expect.any(String) }])
    const to = people[0].id
    const outsider = await client('Третий')
    const r = await post(outsider, 'createRoom', { private: true, name: 'Тихий' })
    expect((await outsider('phone', { room: 'village' })).status).toBe(403)
    expect((await outsider('phone', { room: r.id, to, op: 'ring' })).status).toBe(404)
    await post(a, 'nearby', { z: 0 })
    await post(b, 'phone', { op: 'message', to, text: 'Забери у навеса, БЛЯТЬ!' })
    await post(a, 'nearby', { away: true })
    const mail = await post(a, 'phone')
    expect(mail.messages[0]).toMatchObject({ from: self, text: 'Забери у навеса, ***!' })
    const { call } = await post(b, 'phone', { op: 'ring', to })
    expect((await post(a, 'phone')).call).toMatchObject({ outgoing: false, peer: self })
    await post(a, 'phone', { op: 'accept', call: call.id })
    await post(b, 'phone', { op: 'offer', call: call.id, sdp: 'v=0 test' })
    expect((await post(a, 'phone')).call.sdp).toBe('v=0 test')
    await post(a, 'phone', { op: 'end', call: call.id })
    expect((await post(b, 'phone')).call).toBeNull()
    await post(a, 'phone', { op: 'message', to: 'all', text: 'Еду! Х.у.й, мебель, страхуй' })
    expect((await post(b, 'phone')).messages.at(-1).text).toBe('Еду! ***, мебель, страхуй')
    expect((await post(outsider, 'phone', { room: r.id })).messages).toHaveLength(0)
    const same = await post(b, 'forest')
    expect(same.epoch).toBe(forest.epoch)
    expect(same.fires).toHaveLength(1)
    expect(same.kills).toHaveLength(1)
    await post(b, 'nearby', { z: 0 })
    expect((await a('forest', { ...point, epoch: same.epoch })).status).toBe(410)
    const fresh = await post(b, 'forest')
    expect(fresh.epoch).not.toBe(forest.epoch)
    expect(fresh).toMatchObject({
      fires: [],
      kills: [],
      vehicle: { x: 0, z: 168, driver: null, attached: false },
    })
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('voice requires proximity in the same room and location at both ends', async () => {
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

    const c = await client('Сосед')
    const area = { room: 'village', x: 0, z: 0, yaw: 0 }
    const pollRing = async (user, route = 'nearby', params = {}) =>
      (await user(route, { ...area, ...params })).json()
    await pollRing(a)
    await pollRing(b)
    const to = (await pollRing(a, 'phone')).people[0].id
    const ring = () => pollRing(a, 'phone', { op: 'ring', to })
    const { call } = await ring()
    const listeners = await pollRing(c, 'nearby', { x: 3 })
    expect(listeners.filter((p) => p.ringing).map((p) => p.name)).toEqual(['Второй'])
    expect((await pollRing(c, 'nearby', { x: 3.1 })).some((p) => p.ringing)).toBe(false)
    await pollRing(b, 'forest')
    expect((await pollRing(c)).some((p) => p.ringing)).toBe(false)
    expect((await pollRing(c, 'forest', { x: 1 })).players[0].ringing).toBe(true)
    expect((await pollRing(c, 'forest', { sheltered: true })).players[0].ringing).toBeUndefined()
    await pollRing(b, 'phone', { op: 'accept', call: call.id })
    expect((await pollRing(c, 'forest')).players[0].ringing).toBeUndefined()
    const speaker = (user, enabled = 'yes') =>
      pollRing(user, 'phone', { op: 'speaker', call: call.id, enabled })
    const listen = async (x) => (await pollRing(c, 'forest', { x, voice: {} })).voice
    const talk = (user, broadcast) =>
      pollRing(user, user === a ? 'nearby' : 'forest', { voice: { audio: 'gICA', broadcast } })
    await listen(1)
    expect((await pollRing(a, 'phone')).call.broadcast).toBeUndefined()
    const first = (await speaker(a)).call
    expect(first.broadcast).toBeTruthy()
    expect((await pollRing(b, 'phone')).call).toMatchObject({ loud: false, peerLoud: true })
    await talk(a, first.broadcast)
    await talk(b, first.broadcast)
    await talk(a, undefined)
    expect(await listen(1)).toEqual([])
    const both = (await speaker(b)).call
    expect(both).toMatchObject({ loud: true, peerLoud: true })
    const key = (await speaker(a, 'no')).call.broadcast
    expect(key).toBeTruthy()
    await talk(a, key)
    await talk(b, key)
    expect(await listen(1)).toMatchObject([
      { speaker: 'phone', distance: 1 },
      { speaker: 'local', distance: 1 },
    ])
    await talk(a, key)
    expect(await listen(3.1)).toEqual([])
    await listen(1)
    await talk(a, key)
    await speaker(b, 'no')
    expect(await listen(1)).toEqual([])
    await talk(a, key)
    expect(await listen(1)).toEqual([])
    await pollRing(b, 'phone', { op: 'end', call: call.id })
    const audio = 'gICBgA=='
    async function poll(
      client,
      x,
      send = false,
      route = 'nearby',
      room = 'village',
      sheltered = false,
    ) {
      const response = await client(route, {
        x,
        z: 0,
        yaw: 0,
        room,
        sheltered,
        voice: send ? { audio } : {},
      })
      expect(response.status).toBe(200)
      return (await response.json()).voice
    }
    await poll(b, 17)
    await poll(a, 0, true)
    expect(await poll(b, 17)).toMatchObject([{ name: 'Первый', distance: 17, audio }])
    expect(await poll(b, 17)).toEqual([])
    await poll(a, 0, true)
    expect(await poll(b, 18)).toEqual([])
    await poll(a, 0, true)
    expect(await poll(b, 1)).toEqual([])
    await poll(a, 0, true)
    expect(await poll(b, 1, false, 'forest')).toEqual([])
    await poll(a, 0, true)
    expect(await poll(b, 1, false, 'forest')).toEqual([])
    await poll(a, 0, true, 'forest')
    expect(await poll(b, 1, false, 'forest')).toHaveLength(1)
    await poll(a, 0, true, 'forest')
    expect(await poll(b, 1, false, 'forest', 'village', true)).toEqual([])
    const room = await (await b('createRoom', { private: true, name: 'Тихий' })).json()
    await poll(b, 0, false, 'nearby', room.id)
    await poll(a, 0, true)
    expect(await poll(b, 0, false, 'nearby', room.id)).toEqual([])
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
