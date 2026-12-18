import * as T from 'three'

// Coordinates along and away from the shop facade, in metres.
const c = Math.cos(0.43),
  s = Math.sin(0.43)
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
  return T.MathUtils.lerp(yardHeight(v) * fade, -2.65, basin)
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
  const axis = [-325, -80, ...Array.from({ length: 321 }, (_, i) => i / 4 - 40), 80, 325]
  const geo = new T.PlaneGeometry(650, 650, axis.length - 1, axis.length - 1)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = axis[i % axis.length],
      z = axis[Math.floor(i / axis.length)]
    position.setXYZ(i, x, -z, elevation(x, z))
    uv.setXY(i, 0.5 + x / 650, 0.5 - z / 650)
  }
  geo.computeVertexNormals()
  return geo
}
