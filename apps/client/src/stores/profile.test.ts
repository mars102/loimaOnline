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
    expect(setItem).toHaveBeenCalled()
    for (const [key] of setItem.mock.calls) expect(key).toBe('loima.pending.9')
  } finally {
    vi.unstubAllGlobals()
  }
})

test('reload recovers a queued save even if the earlier response was lost', async () => {
  vi.resetModules()
  const profileStore = await import('./profile')
  const first = { trip: null, stag: true }
  const latest = { trip: { item: 'bottle', cans: 0, eaten: 0 }, stag: true }
  const cache = new Map([
    ['loima.connected', '1'],
    ['loima.pending.12', JSON.stringify({ rev: 1, data: latest, inFlight: JSON.stringify(first) })],
  ])
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => cache.get(k),
    setItem: (k: string, v: string) => cache.set(k, v),
    removeItem: (k: string) => cache.delete(k),
  })
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ id: 12, name: 'Лена', rev: 2, data: first }))
    .mockResolvedValueOnce(Response.json({ rev: 3 }))
  vi.stubGlobal('fetch', fetch)
  try {
    await profileStore.restoreProfile()
    await vi.waitFor(() => expect(profileStore.profile.status).toBe('Сохранено'))
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ id: 12, rev: 2, data: latest })
    expect(cache.has('loima.pending.12')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})
test('newer remote progress is not replaced on reload', async () => {
  vi.resetModules()
  const store = await import('./profile')
  const saved = JSON.stringify({ rev: 2, data: { trip: null, stag: false } })
  vi.stubGlobal('localStorage', { getItem: () => saved })
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ id: 9, rev: 3, name: 'Саша', data: { trip: null, stag: true } }),
    )
  vi.stubGlobal('fetch', fetch)
  try {
    await store.restoreProfile()
    expect(store.readProgress(true)).toBe('1')
    expect(fetch).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})
