import type { RigState } from '../../stores/profile'
const turn = (n: number) => Math.atan2(Math.sin(n), Math.cos(n))
// Play server poses on a continuous clock. Never rewind for a delayed response.
export function rigMotion() {
  const frames: RigState[] = []
  let clock = 0,
    local = 0
  function reset() {
    frames.length = 0
    clock = local = 0
  }
  function push(v: RigState, now: number, received: number) {
    const last = frames.at(-1)
    if (!v.driver) {
      reset()
      return
    }
    if (
      !last ||
      last.driver !== v.driver ||
      v.stamp - last.stamp > 900 ||
      Math.hypot(last.x - v.x, last.z - v.z) > 10
    ) {
      reset()
      clock = now - 155
      local = received
    }
    if (frames.at(-1)?.stamp !== v.stamp) frames.push(v)
    if (frames.length > 20) frames.shift()
  }
  function sample(now: number, serverNow: number) {
    const latest = frames.at(-1)
    if (!latest) return
    const elapsed = Math.max(0, now - local)
    local = now
    clock += elapsed * Math.min(1.09, Math.max(0.91, 1 + (serverNow - 155 - clock - elapsed) / 900))
    while (frames.length > 1 && frames[1].stamp <= clock) frames.shift()
    const a = frames[0],
      b = frames[1]
    if (!b) {
      const dt = Math.min(0.18, Math.max(0, clock - a.stamp) / 1000)
      return {
        x: a.x - Math.sin(a.yaw) * a.speed * dt,
        z: a.z - Math.cos(a.yaw) * a.speed * dt,
        yaw: a.yaw,
      }
    }
    const t = Math.max(0, (clock - a.stamp) / (b.stamp - a.stamp))
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      yaw: a.yaw + turn(b.yaw - a.yaw) * t,
    }
  }
  return { reset, push, sample }
}
