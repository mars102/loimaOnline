import { forestLayout, trail } from '../../packages/shared/src/index.ts'
// One simulation per forest, advanced by elapsed time, not by player count.
const cabin = { x: trail(-82), z: -82 }
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const cells = new Map()
for (const tree of forestLayout().trees) {
  const key = Math.floor(tree.x / 5) * 1024 + Math.floor(tree.z / 5)
  if (!cells.has(key)) cells.set(key, [])
  cells.get(key).push(tree)
}
function clear(x, z) {
  const dx = x - cabin.x,
    dz = z - cabin.z
  if (
    Math.abs(x) > 93 ||
    z < -93 ||
    (dx > -4 && dx < 2.7 && dz > -5.2 && dz < 0.6) ||
    (Math.abs(dx + 2.38) < 1.45 && Math.abs(dz - 0.44) < 0.83) ||
    (Math.abs(dx + 11) < 3 && Math.abs(dz + 9.5) < 0.95) ||
    (Math.abs(dx + 9.77) < 1.35 && Math.abs(dz + 2.85) < 0.81)
  )
    return false
  for (let i = Math.floor((x - 0.45) / 5); i <= Math.floor((x + 0.45) / 5); i++)
    for (let j = Math.floor((z - 0.45) / 5); j <= Math.floor((z + 0.45) / 5); j++) {
      const trees = cells.get(i * 1024 + j)
      if (trees?.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 0.45 ** 2)) return false
    }
  return true
}
const waves = [
  [0, 1, 2],
  [3, 4, 5, 6],
  [7, 8, 9, 10, 11],
]

function move(a, angle, step, crowd = []) {
  for (const turn of [0, 0.45, -0.45, 0.95, -0.95, 1.52, -1.52, 2.1, -2.1]) {
    const x = a.x + Math.sin(angle + turn) * step,
      z = a.z + Math.cos(angle + turn) * step
    if (
      !clear(x, z) ||
      crowd.some(
        (b) => a !== b && distance({ x, z }, b) < 1.1 && distance({ x, z }, b) < distance(a, b),
      )
    )
      continue
    a.x = x
    a.z = z
    a.yaw = angle + turn
    return
  }
}

function graze(stag, hunters, now, dt) {
  const shots = hunters.filter((p) => p.shot > now && distance(p, stag) < 26)
  const threat = (shots.length ? shots : hunters).reduce(
    (best, p) => (!best || distance(p, stag) < distance(best, stag) ? p : best),
    null,
  )
  if (!threat || now < stag.appear) return
  const d = distance(stag, threat)
  if ((d < 3.6 || (threat.shot > now && d < 26)) && now > stag.rest) {
    stag.escape = Math.atan2(stag.x - threat.x, stag.z - threat.z)
    stag.flee = now + 1800
    stag.rest = now + 3900
  }
  const age = (now - stag.appear) / 1000
  const target = {
    x: stag.home.x + 1.6 * Math.sin(age * 0.44),
    z: stag.home.z + 1.25 * Math.sin(age * 0.83),
  }
  const gap = distance(target, stag)
  stag.mode =
    now < stag.flee
      ? 'flee'
      : now < stag.rest || d < 5
        ? 'alert'
        : gap < 0.36 || age % 12 > 8
          ? 'graze'
          : 'walk'
  if (stag.mode === 'flee') move(stag, stag.escape, dt * 5.2)
  else if (stag.mode === 'walk')
    move(stag, Math.atan2(target.x - stag.x, target.z - stag.z), Math.min(gap, dt * 1.35))
  else if (stag.mode === 'alert') stag.yaw = Math.atan2(threat.x - stag.x, threat.z - stag.z)
}

function pursue(state, hunters, now, dt) {
  const loads = new Map()
  for (const w of state.wolves) {
    const score = (p) =>
      distance(p, w) +
      (loads.get(p.id) ?? 0) * 5 -
      (p.id === w.target ? 2 : 0) -
      (p.shot > now ? 4 : 0)
    const target = hunters.reduce((best, p) => (!best || score(p) < score(best) ? p : best), null)
    if (!target) {
      w.mode = 'watch'
      w.until = 0
      continue
    }
    loads.set(target.id, (loads.get(target.id) ?? 0) + 1)
    if (w.target !== target.id) {
      w.target = target.id
      w.until = 0
    }
    const angle = Math.atan2(target.x - w.x, target.z - w.z),
      d = distance(w, target)
    if (w.until > now) {
      if (w.mode === 'windup') w.yaw = angle
      if (w.mode === 'recover') move(w, angle + Math.PI, dt * 1.6, state.wolves)
      continue
    }
    if (w.mode === 'windup' && w.until) {
      if (d < 2.8 && now >= target.safe && clear((w.x + target.x) / 2, (w.z + target.z) / 2)) {
        target.bites++
        target.safe = now + 1150
      }
      w.mode = 'recover'
      w.until = now + 780
      continue
    }
    if (d < 2.1 && now >= target.safe) {
      w.mode = 'windup'
      w.until = now + 470
      w.yaw = angle
      continue
    }
    const side = [0, 1, -1][w.index % 3]
    const flank = d > 4.5 ? side * 0.52 : 0
    w.mode = flank ? 'flank' : 'chase'
    move(
      w,
      angle + flank,
      Math.min(Math.max(0, d - 1.7), dt * (d < 4 ? 3.6 : 1.75 + state.wave * 0.28)),
      state.wolves,
    )
  }
}

export function encounter(room, players, me, input, kills, now) {
  const state = (room.encounter ??= { last: now, wolves: [], wave: 0 })
  const hunters = players.filter(
    (p) => !p.sheltered && distance(p, cabin) < 43 && p.until > now + 1400,
  )
  const fallen = kills.find((k) => k.id === 'Forest stag:0')
  if (input.shot === true) me.shot = now + 600
  if (!fallen && !state.stag && input.call && hunters.includes(me)) {
    const { x, z, bearing } = input.call
    if ([x, z, bearing].every(Number.isFinite) && distance({ x, z }, cabin) < 9 && clear(x, z)) {
      state.stag = {
        home: { x, z },
        x: x + 2.7 * Math.cos(bearing),
        z: z + 2.7 * Math.sin(bearing),
        yaw: -bearing - Math.PI / 2,
        mode: 'walk',
        appear: now + 1350,
        flee: 0,
        rest: 0,
      }
    }
  }
  if (fallen) {
    state.stag = null
    const wave = waves.findIndex((ids) => ids.some((i) => !kills.some((k) => k.id === 'Wolf:' + i)))
    const next = wave < 0 ? 4 : wave + 1
    if (state.wave !== next) {
      state.wave = next
      state.ready = now + 3000
      state.wolves = []
    }
    if (next < 4 && now >= state.ready && hunters.length && !state.wolves.length) {
      const center = hunters.reduce((a, b) => (distance(a, fallen) < distance(b, fallen) ? a : b))
      for (const index of waves[wave]) {
        for (let i = 0; i < 48; i++) {
          const a = index * 2.4 + i * 0.29,
            x = center.x + Math.sin(a) * 13,
            z = center.z + Math.cos(a) * 13
          if (
            !clear(x, z) ||
            state.wolves.some((w) => distance(w, { x, z }) < 2) ||
            hunters.some((h) => distance(h, { x, z }) < 6)
          )
            continue
          state.wolves.push({ index, x, z, yaw: a + Math.PI, mode: 'chase', until: 0 })
          break
        }
      }
    }
    state.wolves = state.wolves.filter((w) => !kills.some((k) => k.id === 'Wolf:' + w.index))
  }
  let remaining = Math.min(300, now - state.last)
  state.last = now
  while (remaining > 0) {
    const step = Math.min(50, remaining)
    const tick = now - remaining + step
    if (state.stag) graze(state.stag, hunters, tick, step / 1000)
    if (state.wolves.length) pursue(state, hunters, tick, step / 1000)
    remaining -= step
  }
  const stag = state.stag
  if (!hunters.includes(me)) return null
  return {
    stag: stag
      ? { x: stag.x, z: stag.z, yaw: stag.yaw, mode: stag.mode, visible: now >= stag.appear }
      : null,
    wave: state.wave,
    wait: Math.max(0, (state.ready ?? 0) - now) / 1000,
    bites: me.bites,
    wolves: state.wolves.map(({ index, x, z, yaw, mode, target }) => ({
      index,
      x,
      z,
      yaw,
      mode,
      attacking: target === me.id,
    })),
  }
}
