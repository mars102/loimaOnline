import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Group each rigid part by colour so the fallback renderer can also draw it.
const materials = new Map<number, T.MeshStandardMaterial>()
export function model(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  parent.add(node)
  node.position.set(x, y, z)
  const parts = new Map<number, T.BufferGeometry[]>()
  function add(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    square = false,
  ) {
    const g = square ? new T.BoxGeometry(2, 2, 2) : new T.SphereGeometry(1, 8, 6)
    g.scale(w, h, d).rotateZ(angle).translate(x, y, z)
    if (!parts.has(c)) parts.set(c, [])
    parts.get(c)!.push(g)
  }
  function finish() {
    for (const [color, gs] of parts) {
      if (!materials.has(color))
        materials.set(
          color,
          new T.MeshStandardMaterial({
            color,
            roughness: 0.92,
            emissive: color,
            emissiveIntensity: 0.23,
          }),
        )
      node.add(new T.Mesh(mergeGeometries(gs), materials.get(color)))
    }
  }
  return { node, add, finish }
}

export function winterPerson(
  front: T.Group | T.Scene,
  name: string,
  i: number,
  coat: number,
  hat: number,
  x = 0,
  y = 0,
  z = 0,
  yaw = 0,
) {
  const cream = 0xf5dfbd,
    dark = 0x39271f
  const body = model(front, x, y, z)
  body.node.name = name
  body.node.rotation.y = yaw
  body.node.scale.setScalar([1, 1.05, 0.96][i])
  const head = model(body.node, 0, 1.58, 0)
  const arm = model(body.node, 0.225, 1.3, 0)
  const skin = [0xd89a73, 0xd7a075, 0xf1b190][i]
  body.add(coat, 0, 1.045, 0, 0.263, 0.43, 0.18)
  body.add(coat, 0, 0.827, 0, 0.26, 0.18, 0.17)
  body.add(hat, 0, 1.396, 0, 0.196, 0.082, 0.177)
  const left = model(body.node, -0.225, 1.3, 0)
  left.add(coat, -0.048, -0.218, 0, 0.088, 0.294, 0.1, -0.12)
  left.add(dark, -0.085, -0.501, 0.05, 0.066, 0.094, 0.079)
  arm.add(coat, 0.045, -0.218, 0, 0.089, 0.294, 0.1, 0.12)
  arm.add(dark, 0.082, -0.501, 0.05, 0.066, 0.094, 0.079)
  head.add(skin, 0, 0, 0, 0.121, 0.156, 0.125)
  head.add(skin, 0, -0.018, 0.12, 0.02, 0.031, 0.023)
  head.add(0x853c33, 0, -0.067, 0.112, 0.032, 0.006, 0.006)
  head.add(hat, 0, 0.106, -0.013, 0.142, 0.114, 0.151)
  head.add(hat, 0, 0.075, 0, 0.15, 0.043, 0.15)
  body.add(dark, 0, 1.05, 0.17, 0.009, 0.29, 0.012, 0, true)
  body.add(cream, 0, 1.29, 0.19, 0.015, 0.029, 0.006, 0, true)
  body.add(hat, -0.109, 1.26, 0.162, 0.052, 0.19, 0.03, -0.21, true)
  head.add(cream, 0, 0.082, 0.15, 0.035, 0.02, 0.004, 0, true)
  for (const side of [-1, 1]) {
    body.add(dark, 0.143 * side, 0.96, 0.15, 0.012, 0.084, 0.013, -side * 0.41, true)
    body.add(cream, 0.143 * side, 1.03, 0.161, 0.008, 0.019, 0.005, 0, true)
    head.add(skin, side * 0.116, -0.014, 0, 0.023, 0.042, 0.024)
    head.add(0xc87861, side * 0.068, -0.024, 0.103, 0.025, 0.014, 0.006)
  }
  arm.add(cream, 0.06, -0.31, 0, 0.086, 0.026, 0.097, 0.12)
  left.add(cream, -0.06, -0.31, 0, 0.086, 0.026, 0.097, -0.12)
  const legs: T.Group[] = []
  if (i === 2) head.add(hat, 0, 0.222, 0, 0.046, 0.048, 0.045)
  for (const s of [-1, 1]) {
    const leg = model(body.node, s * 0.116, 0.8, 0)
    leg.add(0x272b35, 0, -0.35, 0, 0.102, 0.41, 0.109)
    leg.add(dark, 0, -0.704, 0.036, 0.103, 0.096, 0.153)
    leg.finish()
    legs.push(leg.node)
    head.add(cream, s * 0.045, 0.009, 0.112, 0.021, 0.01, 0.006)
    head.add(dark, s * 0.045, 0.009, 0.118, 0.008, 0.009, 0.004)
    head.add(dark, s * 0.045, 0.033, 0.112, 0.025, 0.005, 0.006, s * (i === 1 ? 0.26 : -0.12))
    if (i === 2) head.add(dark, s * 0.103, -0.041, -0.028, 0.034, 0.14, 0.074)
    else head.add(dark, s * 0.022, -0.048, 0.119, 0.027, 0.01, 0.008, -s * 0.18)
  }
  body.finish()
  arm.finish()
  left.finish()
  head.finish()
  return { left: left.node, legs, body: body.node, head: head.node, arm: arm.node, yaw }
}
