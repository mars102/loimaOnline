import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import headUrl from '../assets/player/LeePerrySmith.glb?url'
import skinUrl from '../assets/player/Map-COL.jpg?url'
import type { Garment } from '../systems/Hunt'

// A horizontal section of a garment: height, half width, half depth and forward offset.
type Section = [number, number, number, number?]
function panels(rows: Section[], segments = 16) {
  const coords: number[] = [],
    indices: number[] = []
  for (const [j, [y, w, d, z = 0]] of rows.entries()) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2
      coords.push(w * Math.sin(a), y, z + d * Math.cos(a))
      if (j) {
        const k = j * segments + i,
          n = j * segments + ((i + 1) % segments)
        indices.push(k - segments, n - segments, k, k, n - segments, n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  emissive: 0x141418,
})
// Batch the rigid pieces per joint. Only the joints move during the walk.
function part(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  const pieces: T.BufferGeometry[] = []
  function put(color: number, geo: T.BufferGeometry, x = 0, y = 0, z = 0, angle = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    g.rotateZ(angle).translate(x, y, z)
    const tint = new T.Color(color)
    const rgb = new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b)
    g.setAttribute('color', rgb)
    pieces.push(g)
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(c, new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.23), x, y, z, angle)
  }
  function oval(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(c, new T.SphereGeometry(1, 12, 8).scale(w, h, d), x, y, z, angle)
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), cloth)
    node.add(mesh)
    return node
  }
  return { node, put, box, oval, finish }
}
const leather = 0x49332b,
  sole = 0x211e21,
  denim = 0x344354,
  ochre = 0xe29a31,
  cream = 0xeed6aa,
  fur = 0x8d5030
export function hiker(body: T.Group, refresh: () => void, scan = true, variant = 0) {
  const teal = [0x226568, 0x873944, 0x345079, 0x58613b][variant % 4]
  const shade = document.createElement('canvas')
  shade.width = shade.height = 64
  const ctx = shade.getContext('2d')!
  const fade = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  fade.addColorStop(0, 'rgba(8,15,23,.64)')
  fade.addColorStop(1, 'rgba(8,15,23,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.05, 0.68),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.043
  body.add(shadow)
  const torso = part(body, 0, 0.91)
  const head = part(torso.node, 0, 0.715, 0.025)
  if (!scan) head.node.scale.setScalar(1.13)
  const fallback = part(head.node)
  fallback.oval(0xd29974, 0, 0.025, 0, 0.085, 0.124, 0.103)
  fallback.oval(0xca8669, 0, 0.016, 0.105, 0.014, 0.026, 0.018)
  for (const s of [-1, 1]) fallback.oval(sole, s * 0.036, 0.039, 0.096, 0.009, 0.005, 0.006)
  for (const s of [-1, 1]) {
    fallback.oval(0xc98464, s * 0.082, 0.033, 0, 0.016, 0.029, 0.017)
    fallback.box(0x51362b, s * 0.035, 0.056, 0.097, 0.038, 0.007, 0.006)
  }
  fallback.oval(0x54382c, 0, -0.036, 0.068, 0.071, 0.061, 0.047)
  fallback.oval(0x321f1d, 0, -0.023, 0.113, 0.025, 0.004, 0.004)
  fallback.finish()
  let requested = false
  function loadFace() {
    if (requested) return
    requested = true
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) =>
        new GLTFLoader().loadAsync(headUrl),
      ),
      new T.TextureLoader().loadAsync(skinUrl),
    ])
      .then(([gltf, map]) => {
        const mesh = gltf.scene.getObjectByName('LeePerrySmith')
        if (!(mesh instanceof T.Mesh)) return
        map.flipY = true
        map.colorSpace = T.SRGBColorSpace
        // Tuck the scan's shoulder section into the collar.
        const position = mesh.geometry.attributes.position
        for (let i = 0; i < position.count; i++) {
          if (position.getY(i) < -1.3)
            position.setXYZ(
              i,
              position.getX(i) * 0.38,
              Math.max(-2.2, position.getY(i)),
              position.getZ(i) * 0.45,
            )
        }
        mesh.material = new T.MeshStandardMaterial({
          map,
          roughness: 0.79,
          emissive: 0xffffff,
          emissiveMap: map,
          emissiveIntensity: 0.18,
        })
        mesh.scale.setScalar(0.05)
        head.node.add(mesh)
        fallback.node.visible = false
        refresh()
      })
      .catch(() => {
        /* Remain playable if the optional face assets cannot load. */
      })
  }
  // The scan was captured with closed eyes. Fit tinted snow glasses to the temples.
  const glasses = part(head.node)
  for (const s of [-1, 1]) {
    glasses.oval(0x211c1b, s * 0.038, 0.087, 0.094, 0.041, 0.027, 0.014)
    glasses.oval(0x365568, s * 0.038, 0.087, 0.098, 0.037, 0.023, 0.013)
    glasses.oval(0x8ba9ae, s * 0.039, 0.098, 0.108, 0.023, 0.002, 0.002)
    glasses.box(0x272327, s * 0.074, 0.092, 0.042, 0.008, 0.009, 0.112)
  }
  glasses.box(0x242323, 0, 0.095, 0.105, 0.032, 0.008, 0.008)
  glasses.finish()
  const hat = part(head.node, 0, 0.049, -0.004)
  hat.node.scale.set(0.94, 0.88, 0.92)
  hat.put(
    ochre,
    panels(
      [
        [0.077, 0.096, 0.119],
        [0.143, 0.092, 0.111],
        [0.182, 0.074, 0.086],
        [0.207, 0.042, 0.049],
        [0.215, 0, 0],
      ],
      28,
    ),
  )
  hat.put(
    0xbb651e,
    panels(
      [
        [0.066, 0.093, 0.115],
        [0.07, 0.102, 0.127],
        [0.115, 0.102, 0.127],
        [0.12, 0.094, 0.12],
      ],
      28,
    ),
  )
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    hat.oval(ochre, 0.101 * Math.sin(a), 0.093, 0.126 * Math.cos(a), 0.003, 0.023, 0.003)
  }
  hat.box(leather, 0, 0.092, 0.13, 0.046, 0.026, 0.005)
  hat.finish()
  torso.put(
    denim,
    panels([
      [-0.17, 0.145, 0.1],
      [-0.08, 0.175, 0.132],
      [0.16, 0.155, 0.118],
    ]),
  )
  torso.oval(0x283336, 0, 0.61, 0, 0.146, 0.094, 0.139)
  torso.oval(0x9f4f24, 0, 0.599, 0.01, 0.154, 0.055, 0.15)
  torso.oval(ochre, 0, 0.577, 0.01, 0.16, 0.037, 0.155)
  torso.oval(0xd07428, 0, 0.554, 0.01, 0.158, 0.025, 0.152)
  torso.finish()
  function jacket(isFur: boolean) {
    const item = part(torso.node),
      c = isFur ? fur : teal
    const bottom = isFur ? -0.255 : -0.12
    const rows: Section[] = [
      [bottom, 0, 0],
      [bottom, 0.215, 0.158],
      [bottom + 0.04, 0.221, 0.162],
    ]
    for (let i = 0; i < 5; i++) {
      const y = bottom + 0.045 + ((0.41 - bottom) * i) / 5
      const w = 0.211 - 0.023 * Math.sin(i * 0.82) + (isFur ? Math.max(0, 0.045 - i * 0.013) : 0)
      rows.push([y, w, 0.15], [y + 0.028, w + 0.009, 0.159], [y + 0.076, w + 0.008, 0.157])
    }
    rows.push([0.495, 0.235, 0.146], [0.55, 0.197, 0.12], [0.59, 0.094, 0.091], [0.59, 0, 0])
    if (isFur)
      for (const row of rows)
        if (row[0] < 0) {
          row[1] = Math.max(0.25, row[1])
          row[2] += 0.041
        }
    item.put(c, panels(rows, 24))
    item.box(leather, 0, (bottom + 0.53) / 2, 0.158, 0.018, 0.53 - bottom, 0.012)
    for (const s of [-1, 1]) {
      item.box(isFur ? leather : 0x154549, s * 0.13, 0.066, 0.132, 0.026, 0.153, 0.022, -s * 0.44)
      item.box(0x715242, s * 0.155, 0.34, 0.104, 0.035, 0.416, 0.047, s * 0.11)
    }
    if (isFur) {
      item.put(
        cream,
        panels([
          [bottom, 0.255, 0.204],
          [bottom + 0.02, 0.266, 0.211],
          [bottom + 0.066, 0.265, 0.21],
          [bottom + 0.07, 0.255, 0.196],
        ]),
      )
      item.put(
        leather,
        panels([
          [0.11, 0.21, 0.164],
          [0.158, 0.21, 0.164],
        ]),
      )
      item.box(0xdbb869, 0, 0.137, 0.17, 0.047, 0.043, 0.012)
    }
    item.oval(isFur ? cream : 0x143e44, 0, 0.532, -0.104, 0.198, 0.119, 0.13)
    item.oval(isFur ? leather : 0x102c34, 0, 0.566, -0.124, 0.142, 0.077, 0.105)
    item.oval(isFur ? cream : ochre, 0, 0.603, 0.018, 0.152, 0.058, 0.157)
    return item.finish()
  }
  const parka = jacket(false),
    coat = jacket(true)
  const pack = part(torso.node, 0, 0.26, -0.175)
  pack.box(0x52533e, 0, 0, 0, 0.31, 0.378, 0.15)
  pack.box(leather, 0, -0.153, -0.012, 0.311, 0.082, 0.154)
  pack.box(0x77734d, 0, 0.127, -0.048, 0.321, 0.137, 0.127)
  pack.box(0x626046, 0, -0.052, -0.093, 0.245, 0.132, 0.061)
  for (const s of [-1, 1]) {
    pack.box(leather, s * 0.096, 0.067, -0.117, 0.025, 0.225, 0.02)
    pack.box(0xddbc7a, s * 0.096, 0.042, -0.13, 0.036, 0.032, 0.009)
  }
  pack.finish()
  const limbs = [-1, 1].map((s) => {
    const hip = part(body, s * 0.102, 0.874)
    hip.put(
      denim,
      panels([
        [-0.46, 0.079, 0.081],
        [-0.39, 0.084, 0.085],
        [-0.25, 0.092, 0.098],
        [-0.1, 0.099, 0.12],
        [0.04, 0.093, 0.11],
      ]),
    )
    hip.box(0x293847, s * 0.085, -0.242, 0, 0.031, 0.13, 0.137)
    hip.finish()
    const knee = part(hip.node, 0, -0.411)
    knee.oval(denim, 0, 0, 0, 0.082, 0.077, 0.089)
    knee.put(
      denim,
      panels([
        [-0.31, 0.069, 0.07],
        [-0.23, 0.081, 0.087, -0.015],
        [-0.16, 0.077, 0.085, -0.016],
        [-0.04, 0.076, 0.084],
        [0, 0.077, 0.08],
      ]),
    )
    knee.finish()
    const boot = part(knee.node, 0, -0.373)
    boot.put(
      leather,
      panels([
        [-0.041, 0.071, 0.089],
        [0.034, 0.073, 0.085],
        [0.103, 0.079, 0.081],
        [0.12, 0.078, 0.084],
        [0.121, 0, 0],
      ]),
    )
    boot.box(leather, 0, -0.006, 0.052, 0.151, 0.117, 0.274)
    boot.box(sole, 0, -0.067, 0.053, 0.155, 0.046, 0.28)
    for (let i = 0; i < 4; i++) boot.box(0xb5966a, 0, 0.016 + i * 0.024, 0.087, 0.089, 0.009, 0.012)
    boot.finish()
    const sock = part(knee.node, 0, -0.247)
    sock.put(
      0xb5262c,
      panels([
        [-0.012, 0.085, 0.095],
        [0.086, 0.087, 0.097],
      ]),
    )
    for (const y of [0.018, 0.052])
      sock.put(
        cream,
        panels([
          [y, 0.089, 0.099],
          [y + 0.014, 0.089, 0.099],
        ]),
      )
    sock.finish()
    const shoulder = part(torso.node, s * 0.224, 0.451)
    const elbow = part(shoulder.node, s * 0.057, -0.302)
    const hand = part(elbow.node, 0, -0.28)
    hand.oval(leather, 0, -0.048, 0.006, 0.049, 0.097, 0.063)
    hand.oval(leather, -s * 0.027, -0.03, 0.057, 0.032, 0.054, 0.03)
    hand.finish()
    const mitten = part(hand.node)
    mitten.oval(0xc2322b, 0, -0.046, 0, 0.063, 0.113, 0.081)
    mitten.oval(0xc2322b, -s * 0.036, -0.028, 0.069, 0.036, 0.058, 0.041)
    mitten.put(
      cream,
      panels([
        [0.007, 0.069, 0.087],
        [0.045, 0.069, 0.087],
      ]),
    )
    mitten.finish()
    function sleeve(c: number) {
      const upper = part(shoulder.node),
        lower = part(elbow.node)
      upper.oval(c, 0, 0, 0, 0.092, 0.09, 0.113)
      upper.put(
        c,
        panels([
          [-0.313, 0.078, 0.086],
          [-0.267, 0.083, 0.09],
          [-0.226, 0.075, 0.09],
          [-0.112, 0.092, 0.108],
          [0, 0.092, 0.113],
        ]),
        s * 0.004,
        0,
        0,
        s * 0.17,
      )
      lower.oval(c, 0, 0, 0, 0.08, 0.08, 0.088)
      lower.put(
        c,
        panels([
          [-0.27, 0.065, 0.067],
          [-0.232, 0.076, 0.072],
          [-0.155, 0.076, 0.084],
          [-0.075, 0.072, 0.077],
          [0, 0.079, 0.085],
        ]),
      )
      lower.put(
        c === fur ? cream : 0x12393c,
        panels([
          [-0.285, 0.066, 0.07],
          [-0.235, 0.075, 0.077],
        ]),
      )
      return [upper.finish(), lower.finish()]
    }
    return {
      s,
      hip: hip.node,
      knee: knee.node,
      boot: boot.node,
      sock: sock.node,
      shoulder: shoulder.node,
      elbow: elbow.node,
      mitten: mitten.node,
      regular: sleeve(teal),
      winter: sleeve(fur),
    }
  })
  function dress(worn: Set<Garment>) {
    coat.visible = worn.has('Шуба')
    parka.visible = !coat.visible
    for (const l of limbs) {
      l.regular.forEach((o) => (o.visible = parka.visible))
      l.winter.forEach((o) => (o.visible = coat.visible))
      l.sock.visible = worn.has('Носки')
      l.mitten.visible = worn.has('Варежки')
    }
  }
  function animate(phase: number, motion: number, run: boolean, riding = false, passenger = false) {
    if (scan) loadFace()
    if (riding) {
      torso.node.rotation.set(passenger ? 0.04 : 0.21, 0, 0)
      torso.node.position.y = 0.91
      head.node.rotation.set(-0.16, 0, 0)
      for (const l of limbs) {
        l.hip.rotation.set(passenger ? -1.42 : -1.04, 0, l.s * (passenger ? 0.14 : 0.33))
        l.knee.rotation.x = passenger ? 1.54 : 1.27
        l.boot.rotation.x = -0.23
        l.shoulder.rotation.x = passenger ? -0.42 : -1.02
        l.elbow.rotation.x = -0.66
      }
      return
    }
    head.node.rotation.x = 0
    const swing = Math.sin(phase) * motion
    torso.node.rotation.y = 0.095 * swing
    torso.node.rotation.x = 0.035 + (run ? 0.16 : 0.045) * motion
    torso.node.position.y = 0.91 + 0.026 * Math.abs(swing)
    head.node.rotation.y = -0.07 * swing
    for (const l of limbs) {
      const stride = l.s * swing
      const bend = Math.max(0, -l.s * Math.cos(phase)) * motion
      l.hip.rotation.z = 0
      l.hip.rotation.x = stride * (run ? 0.76 : 0.53) - 0.09 - 0.24 * bend
      l.knee.rotation.x = 0.14 + bend * (run ? 1.13 : 0.66)
      l.boot.rotation.x = -l.hip.rotation.x - l.knee.rotation.x + 0.29 * bend
      l.shoulder.rotation.x = -stride * (run ? 0.78 : 0.45) + 0.12
      l.elbow.rotation.x = -0.26 - (run ? 0.84 : 0.19) * motion
    }
  }
  return { animate, dress, shadow }
}
