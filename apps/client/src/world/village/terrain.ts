import * as T from 'three'

// Coordinates along and away from the shop facade, in metres.
const c = Math.cos(0.43),
  s = Math.sin(0.43)
export const memorialOffset = 19.5
export const drop = 0.8
export function yardHeight(z: number) {
  // Keep the gravel below the straight ramp, blending into the shoulder.
  const t = T.MathUtils.clamp((z - 4.65) / 3.35, 0, 1)
  return -drop * (1 - t * t * (2 - t))
}
export function elevation(x: number, z: number) {
  const u = (x - 7.6) * c - (z - 14.4) * s
  const v = -(x - 7.6) * s - (z - 14.4) * c
  const fade =
    T.MathUtils.smoothstep(u, -39, -29) *
    (1 - T.MathUtils.smoothstep(u, 10, 19)) *
    T.MathUtils.smoothstep(v, -19, -8)
  // Level the house footprint and blend the hollow back into the verge.
  const smooth = T.MathUtils.smoothstep
  const basin =
    smooth(u, -44, -32) *
    (1 - smooth(u, -20, -10)) *
    smooth(v, -18, -6) *
    (1 - smooth(v, 4.3, 7.65))
  // Meet the level shoulder before the bend beside the blue annex.
  const driveway = smooth(8, 9.5, u) * (1 - smooth(13, 15, u)) * smooth(3, 6, v)
  const ground = T.MathUtils.lerp(yardHeight(v + 1.6 * driveway) * fade, -2.65, basin)
  const plaza =
    (1 - smooth(Math.abs(u - memorialOffset), 5.5, 7)) * (1 - smooth(Math.abs(v + 1), 3.6, 5))
  // Distance across the main road, perpendicular to the row of apartment blocks.
  const across = (15 * x + 21 * z) / Math.hypot(15, 21)
  const lowland = smooth(across, 8, 29) * (1 - smooth(x, -40, -19)) * (1 - smooth(across, 56, 78))
  return T.MathUtils.lerp(ground, -drop, plaza) - 4 * lowland
}
export function walkingHeight(x: number, z: number) {
  const u = -(x - 7.6) * c + (z - 14.4) * s
  const v = -(x - 7.6) * s - (z - 14.4) * c
  if (u >= 7.05 && u <= 8.65 && v >= 4 && v <= 8)
    return Math.max(elevation(x, z), 0.42 - drop + ((v - 4) * (drop - 0.38)) / 4)
  return elevation(x, z)
}

// Concentrate vertices in the yards, leaving the distant ground coarse.
export function meadow() {
  const yards = Array.from({ length: 321 }, (_, i) => i / 4 - 40)
  // Sample the descent and the side streets without subdividing the whole map.
  const xs = [-325, ...Array.from({ length: 94 }, (_, i) => i - 134), ...yards, 80, 325]
  const zs = [-325, -80, ...yards, ...Array.from({ length: 120 }, (_, i) => 41 + i), 325]
  const geo = new T.PlaneGeometry(650, 650, xs.length - 1, zs.length - 1)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = xs[i % xs.length],
      z = zs[Math.floor(i / xs.length)]
    position.setXYZ(i, x, -z, elevation(x, z))
    uv.setXY(i, 0.5 + x / 650, 0.5 - z / 650)
  }
  geo.computeVertexNormals()
  return geo
}
