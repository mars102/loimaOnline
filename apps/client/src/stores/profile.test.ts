import { test, expect, vi } from 'vitest'
import { Hunt } from '../systems/Hunt'
import { restoreProfile, writeProgress, profile } from './profile'

test('buying supplies and earning an achievement syncs the latest trip without touching the guest', async () => {
  const setItem = vi.fn()
  vi.stubGlobal('localStorage', { getItem: () => '1', setItem })
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ id: 9, rev: 4, name: 'Саша', data: { trip: null, stag: false } }),
    )
    .mockResolvedValueOnce(Response.json({ rev: 5 }))
    .mockResolvedValueOnce(Response.json({ rev: 6 }))
  vi.stubGlobal('fetch', fetch)
  try {
    await restoreProfile()
    const hunt = new Hunt(true)
    expect(hunt.buy()).toBe(true)
    expect(hunt.buyCan()).toBe(true)
    writeProgress('1', true)
    await vi.waitFor(() => expect(profile.status).toBe('Сохранено'))
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(fetch.mock.calls[2][0]).toBe('/api/save')
    expect(JSON.parse(fetch.mock.calls[2][1].body)).toMatchObject({
      id: 9,
      rev: 5,
      data: { stag: true, trip: { item: 'bottle', cans: 1 } },
    })
    expect(setItem).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
