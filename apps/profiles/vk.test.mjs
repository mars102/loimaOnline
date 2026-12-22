import { test, expect, vi } from 'vitest'
import { createServer } from 'node:http'
import { createHash, createHmac } from 'node:crypto'
import { profiles } from './api.mjs'

test('VK launch checks app, user, timestamp and session without a cookie', async () => {
  vi.stubEnv('VK_APP_ID', '123')
  vi.stubEnv('VK_APP_SECRET', 'test-only')
  const server = createServer(profiles(':memory:', true))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const post = (route, data, session = '') =>
      globalThis.fetch('http://127.0.0.1:' + server.address().port + '/api/' + route, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Loima': '1',
          Origin: 'https://127.0.0.1:' + server.address().port,
          'X-Forwarded-Proto': 'https',
          ...(session ? { Authorization: 'Bearer ' + session } : {}),
        },
        body: JSON.stringify(data),
      })
    function launch(app, id, ts = Math.floor(Date.now() / 1000)) {
      const params = 'vk_app_id=' + app + '&vk_ts=' + ts + '&vk_user_id=' + id
      return (
        params + '&sign=' + createHmac('sha256', 'test-only').update(params).digest('base64url')
      )
    }
    const query = launch(123, 456)
    expect(await (await post('config', {})).json()).toEqual({ vkAppId: '123' })
    for (const bad of [
      query.replace('456', '987'),
      launch(222, 456),
      launch(123, 456, 1),
      'vk_app_id=123&vk_user_id=456',
    ]) {
      expect((await post('vk', { query: bad })).status).toBe(401)
    }
    const player = await (await post('vk', { query })).json()
    expect(player.sessionToken).toBeTruthy()
    const second = await (await post('vk', { query: launch(123, 987) })).json()
    const position = { x: 1, z: 2, yaw: 0 }
    const identity = { nickname: 'Следопыт', vkName: 'Анна Северова' }
    expect((await post('identity', identity)).status).toBe(401)
    expect(
      (await post('identity', { nickname: ' ', vkName: null }, player.sessionToken)).status,
    ).toBe(400)
    expect((await post('identity', identity, player.sessionToken)).status).toBe(200)
    await post('nearby', position, player.sessionToken)
    const neighbors = async (x = 3) =>
      await (await post('nearby', { ...position, x }, second.sessionToken)).json()
    expect(await neighbors()).toEqual([
      { ...position, id: expect.any(String), name: identity.vkName },
    ])
    expect(await neighbors(70)).toEqual([])
    await post('identity', { nickname: identity.nickname, vkName: null }, player.sessionToken)
    await post('nearby', position, player.sessionToken)
    expect(await neighbors()).toEqual([
      { ...position, id: expect.any(String), name: identity.nickname },
    ])
    await post('nearby', { leave: true }, player.sessionToken)
    expect(await neighbors()).toEqual([])
    const room = await (
      await post('createRoom', { name: 'Зимовье', private: true }, player.sessionToken)
    ).json()
    expect(room.capacity).toBe(20)
    expect(await (await post('rooms', {})).text()).not.toContain(room.id)
    expect((await post('joinRoom', { room: 'wrong' }, second.sessionToken)).status).toBe(404)
    await post('nearby', { ...position, room: room.id }, player.sessionToken)
    expect(await neighbors()).toEqual([])
    expect(
      await (await post('nearby', { ...position, room: room.id }, second.sessionToken)).json(),
    ).toHaveLength(1)
    for (let i = 0; i < 19; i++) {
      const guest = await (await post('vk', { query: launch(123, 9000 + i) })).json()
      expect((await post('joinRoom', { room: room.id }, guest.sessionToken)).status).toBe(
        i === 18 ? 409 : 200,
      )
    }
    const restored = await (await post('vk', { query })).json()
    expect(restored).toMatchObject({ name: identity.nickname, vkName: null })
    const save = { id: player.id, rev: 0, data: { trip: null, stag: true } }
    expect((await post('save', save)).status).toBe(401)
    expect((await post('save', save, player.sessionToken)).status).toBe(200)
    expect((await (await post('vk', { query })).json()).data.stag).toBe(true)
    expect((await (await post('vk', { query: launch(123, 987) })).json()).data.stag).toBe(false)
    const game =
      'api_id=123&viewer_id=456&auth_key=' +
      createHash('md5').update('123_456_test-only').digest('hex')
    expect((await post('vk', { query: game })).status).toBe(401)
    vi.stubEnv('VK_GAME_AUTH', '1')
    expect((await (await post('vk', { query: game })).json()).id).toBe(player.id)
  } finally {
    server.close()
    vi.unstubAllEnvs()
  }
})
