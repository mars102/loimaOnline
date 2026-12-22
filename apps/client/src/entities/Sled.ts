import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The front of the sledge faces -Z, as does the snow bike.
export function makeSled() {
  const root = new T.Group()
  root.name = 'Пассажирские сани'
  const oak = 0xbd7741,
    ash = 0xe6b379,
    steel = 0x78929b,
    frame = 0x17363a,
    leather = 0x7d3825
  const pieces: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, color: number) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    const c = new T.Color(color)
    const rgb = new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b)
    geo.setAttribute('color', rgb)
    pieces.push(geo)
  }
  function plank(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: number,
    tilt = 0,
  ) {
    add(new T.BoxGeometry(w, h, l).rotateX(tilt).translate(x, y, z), c)
  }
  for (const s of [-1, 1]) {
    const x = 0.365 * s
    const curve = new T.CatmullRomCurve3(
      [
        [0.08, 0.88],
        [0.06, -0.56],
        [0.09, -0.83],
        [0.24, -1],
        [0.34, -0.92],
      ].map(([y, z]) => new T.Vector3(x, y, z)),
    )
    add(new T.TubeGeometry(curve, 22, 0.036, 7), steel)
    plank(x, 0.044, 0, 0.098, 0.022, 1.66, frame)
    for (const z of [-0.61, 0.12, 0.68]) {
      plank(x, 0.21, z, 0.052, 0.28, 0.052, frame)
      plank(x, 0.46, z, 0.035, 0.43, 0.035, steel)
      plank(x + 0.022 * s, 0.54, z, 0.022, 0.03, 0.032, 0xf5c06d)
    }
    plank(x, 0.67, 0.035, 0.062, 0.054, 1.5, ash)
    plank(x, 0.42, 0, 0.052, 0.14, 1.57, oak)
    plank(x, 0.765, 0.58, 0.055, 0.61, 0.056, frame, 0.16)
    plank(x, 0.47, 0.8, 0.108, 0.066, 0.028, 0xef502c)
    for (let i = 0; i < 3; i++) plank(x, 0.48, -0.77 + i * 0.09, 0.057, 0.042, 0.044, 0xf3cb72)
  }
  for (let i = -3; i <= 3; i++) plank(i * 0.101, 0.29, 0, 0.096, 0.038, 1.65, i % 2 ? oak : ash)
  for (let i = 0; i < 3; i++) plank(0, 0.66 + i * 0.14, 0.55 + i * 0.024, 0.77, 0.122, 0.043, oak)
  for (const z of [-0.61, 0.12, 0.68]) plank(0, 0.24, z, 0.79, 0.06, 0.07, frame)
  add(new RoundedBoxGeometry(0.65, 0.16, 0.58, 2, 0.05).translate(0, 0.414, 0.13), leather)
  add(
    new RoundedBoxGeometry(0.65, 0.42, 0.13, 2, 0.04).rotateX(0.16).translate(0, 0.74, 0.47),
    leather,
  )
  for (let i = -2; i <= 2; i++) plank(i * 0.117, 0.74, 0.393, 0.009, 0.35, 0.011, 0xab5732, 0.16)
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 })
  function batch() {
    const mesh = new T.Mesh(mergeGeometries(pieces), material)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    pieces.length = 0
    return mesh
  }
  batch()
  for (const sign of [-1, 1]) {
    const a = new T.Vector3(0.34 * sign, 0.31, -0.68),
      b = new T.Vector3(0, 0.31, -1.55)
    add(new T.TubeGeometry(new T.LineCurve3(a, b), 1, 0.023, 7), frame)
  }
  plank(0, 0.31, -1.53, 0.1, 0.07, 0.17, 0xe39c30)
  const hitch = batch()
  return { root, hitch }
}
