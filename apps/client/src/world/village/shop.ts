import { snow } from './winter'
import type { VillageKit, BoxArgs } from './types'
import { yardHeight, drop } from './terrain'
import * as T from 'three'

export function makeShop({
  scene,
  box,
  mesh,
  flat,
  mat,
  sign,
  buildings,
  obstacles,
}: Pick<
  VillageKit,
  'scene' | 'box' | 'mesh' | 'flat' | 'mat' | 'sign' | 'buildings' | 'obstacles'
>) {
  const g = new T.Group(),
    angle = Math.PI + 0.43
  g.position.set(7.6, 0, 14.4)
  g.rotation.y = angle
  scene.add(g)
  buildings.push({ x: g.position.x, z: g.position.z, w: 14, d: 8, angle, shop: true })
  function block(x: number, z: number, w: number, d: number) {
    const p = g.localToWorld(new T.Vector3(x, 0, z))
    obstacles.push({ x: p.x, z: p.z, w, d, angle })
  }
  block(0, 0, 14, 8)
  block(7.85, 2, 1.7, 4)
  block(-7.5, 1, 1, 5)
  const add = (...args: BoxArgs) => box(...args, g)
  const ivory = flat('#e5dfcd'),
    timber = mat('#a28461', 'wood', 1)
  const dark = flat('#302b26'),
    slate = flat('#918f80')
  let state = 217
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
  function painted(
    w: number,
    h: number,
    paint: (c: CanvasRenderingContext2D) => void,
    base: string,
  ) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    paint(c.getContext('2d')!)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    map.userData.base = base
    return new T.MeshStandardMaterial({ map, roughness: 0.86 })
  }
  const siding = painted(
    3072,
    672,
    (c) => {
      for (let y = 0; y < 672; y += 32) {
        c.fillStyle = ['#138573', '#218c79', '#198573', '#248572'][Math.floor(rand() * 4)]
        c.fillRect(0, y, 3072, 32)
        c.fillStyle = '#094c49'
        c.fillRect(0, y, 3072, 3)
        c.fillStyle = '#64a695'
        c.fillRect(0, y + 3, 3072, 1)
        for (let i = 0; i < 1000; i++) {
          c.fillStyle = rand() < 0.5 ? '#00312b22' : '#f5e6bf1c'
          c.fillRect(rand() * 3072, y + rand() * 32, rand() * 65, rand() * 3)
        }
      }
      for (let i = 0; i < 900; i++) {
        const x = rand() * 3072,
          y = rand() * 672
        for (let j = 0; j < 20; j++) {
          c.fillStyle = rand() < 0.5 ? '#a48160a0' : '#dac8a477'
          c.fillRect(x + rand() * 48, y + rand() * 15, rand() * 12, rand() * 4)
        }
      }
      const shade = c.createLinearGradient(0, 0, 0, 672)
      shade.addColorStop(0, '#00130dd0')
      shade.addColorStop(0.14, '#00130d00')
      shade.addColorStop(0.78, '#00130d00')
      shade.addColorStop(1, '#00130d99')
      c.fillStyle = shade
      c.fillRect(0, 0, 3072, 672)
    },
    '#198573',
  )
  add(14, 0.24, 8, 0, 0.1, 0, slate)
  add(14, 2.88, 8, 0, 1.66, 0, siding)
  for (const x of [-6.91, 6.91]) add(0.19, 3, 8.13, x, 1.63, 0, ivory)
  // Corrugated sheets with a continuous ridge and closed gables.
  const length = Math.hypot(4.44, 3.35)
  for (const side of [-1, 1]) {
    const sheet = new T.PlaneGeometry(14.86, length, 960, 7)
    const pos = sheet.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.029 * Math.cos(((i % 961) * Math.PI) / 4))
    sheet.computeVertexNormals()
    const roof = mesh(sheet, snow, g)
    slate.side = T.DoubleSide
    roof.position.set(0, 4.775, side * 2.22)
    roof.rotation.x = -Math.PI / 2 + side * Math.atan2(3.35, 4.44)
    add(14.82, 0.13, 0.12, 0, 3.06, side * 4.4, timber)
    const end = new T.Shape()
    end.moveTo(-4.4, 0)
    end.lineTo(0, 3.35)
    end.lineTo(4.4, 0)
    const panel = mesh(new T.ShapeGeometry(end), timber, g)
    timber.side = T.DoubleSide
    panel.rotation.y = (side * Math.PI) / 2
    panel.position.set(side * 7, 3.09, 0)
  }
  add(14.9, 0.13, 0.22, 0, 6.45, 0, slate)
  add(0.22, 1, 0.22, 4.4, 6.18, 0.6, dark)
  add(0.36, 0.07, 0.36, 4.4, 6.7, 0.6, slate)
  const glass = painted(
    512,
    384,
    (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 384)
      ;['#223339', '#657980', '#54553f', '#aa9e88', '#434b47'].forEach((v, i) =>
        grad.addColorStop(i / 4, v),
      )
      c.fillStyle = grad
      c.fillRect(0, 0, 512, 384)
      for (let i = 0; i < 2400; i++) {
        c.fillStyle = rand() < 0.5 ? '#151d2033' : '#ecede220'
        c.fillRect(rand() * 512, rand() * 384, rand() * 12, rand() * 18)
      }
    },
    '#485557',
  )
  for (const x of [-4.25, -0.53, 3.2]) {
    add(1.84, 1.44, 0.12, x, 1.81, 4.04, ivory)
    add(1.61, 1.2, 0.04, x, 1.81, 4.11, glass)
    for (const dx of [-0.27, 0.27]) add(0.058, 1.24, 0.07, x + dx, 1.81, 4.15, ivory)
    add(0.52, 0.04, 0.06, x, 1.83, 4.15, ivory)
    add(1.9, 0.08, 0.28, x, 1.08, 4.12, ivory)
  }
  sign('МАГАЗИН • ЛАВКА', 3.1, 0.42, 1.51, 2.76, 4.09, g, '#ddd8c2', '#a43729')
  function board(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: string,
    lines: string[],
  ) {
    add(w + 0.06, h + 0.06, 0.06, x, y, z, ivory)
    add(w, h, 0.04, x, y, z + 0.04, flat(color))
    lines.forEach((s, i) =>
      sign(
        s,
        w * 0.96,
        (h / lines.length) * 0.88,
        x,
        y + h * (0.5 - (i + 0.5) / lines.length),
        z + 0.066,
        g,
        color,
        '#fff6dc',
      ),
    )
  }
  board(6, 2, 4.06, 1, 1.58, '#195190', [
    'ПОТРЕБОБЩЕСТВО',
    'МАГАЗИН',
    '№ 2',
    'ТОВАРЫ',
    'ПОВСЕДНЕВНОГО',
    'СПРОСА',
  ])
  board(-2.39, 1.96, 4.06, 1.44, 0.93, '#378f84', ['ДОБРО ПОЖАЛОВАТЬ', 'В ЛОЙМУ'])
  add(1, 2.34, 5, -7.5, 1.16, 1, flat('#25598a'))
  add(1.45, 0.14, 5.5, -7.54, 2.49, 1, slate).rotation.z = 0.22
  sign('ЛАВКА • F', 1.45, 0.32, 7.83, 2.64, 4.14, g, '#193d2d', '#ffe5a1')
  add(0.73, 0.58, 0.35, -6.56, 2, 4.18, slate)
  add(1.7, 2.38, 4, 7.85, 1.19, 2, timber)
  add(2.22, 0.16, 4.88, 7.94, 2.5, 2.2, slate).rotation.z = -0.19
  add(1.23, 2.04, 0.1, 7.84, 1.38, 4.05, dark)
  add(0.93, 1.92, 0.1, 7.76, 1.37, 4.13, flat('#33473b'))
  add(0.07, 0.22, 0.11, 8.12, 1.4, 4.22, ivory)
  const rise = drop - 0.38,
    slope = -Math.atan2(rise, 4)
  for (let i = 0; i < 10; i++)
    add(0.152, 0.09, Math.hypot(4, rise), 7.14 + i * 0.16, 0.375 + rise / 2, 6, timber).rotation.x =
      slope
  for (let i = 0; i < 4; i++)
    add(0.075, 0.96, 0.075, 8.65, 0.88 + (rise * (0.1 + i * 1.22)) / 4, 4.1 + i * 1.22, timber)
  add(0.085, 0.085, Math.hypot(4, rise), 8.65, 1.36 + rise / 2, 6, timber).rotation.x = slope
  // A low strip of grass along the foundation.
  const blades = [],
    colors = []
  for (let i = 0; i < 4600; i++) {
    const x = rand() * 14 - 7,
      z = 4.2 + rand() * 1.14,
      h = 0.09 + rand() ** 3 * 0.44
    blades.push(
      x,
      drop + yardHeight(z),
      z,
      x + 0.033,
      drop + yardHeight(z),
      z,
      x + rand() * 0.22 - 0.11,
      h + drop + yardHeight(z),
      z + 0.06,
    )
    colors.push(
      0.04,
      0.07,
      0.01,
      0.06,
      0.1,
      0.02,
      0.22 + rand() * 0.22,
      0.33 + rand() * 0.25,
      0.055,
    )
  }
  const lawn = new T.BufferGeometry()
  lawn.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
  lawn.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh(lawn, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), g).castShadow =
    false
  const car = new T.Group()
  g.add(car)
  const low = yardHeight(6.94 - 0.78),
    high = yardHeight(6.94 + 0.78)
  car.rotation.x = -Math.atan2(high - low, 1.56)
  car.position.set(-1.35, drop + (low + high) / 2 + 0.02, 6.94)
  block(-1.35, 6.94, 4.52, 1.8)
  const red = new T.MeshStandardMaterial({ color: '#ad1926', roughness: 0.31, metalness: 0.18 }),
    rubber = flat('#212124'),
    chrome = flat('#aba99f')
  const shade = painted(
    256,
    128,
    (c) => {
      c.scale(2, 1)
      const gradient = c.createRadialGradient(64, 64, 18, 64, 64, 64)
      gradient.addColorStop(0, '#1c130ce0')
      gradient.addColorStop(0.58, '#21160f94')
      gradient.addColorStop(1, '#21160f00')
      c.fillStyle = gradient
      c.fillRect(0, 0, 128, 128)
    },
    '#47372e',
  )
  const shadowGeo = new T.PlaneGeometry(6.6, 3.55, 1, 36)
  shadowGeo.rotateX(-Math.PI / 2)
  const coords = shadowGeo.attributes.position
  for (let i = 0; i < coords.count; i++)
    coords.setY(i, drop + yardHeight(coords.getZ(i) + 6.94) + 0.025)
  const shadow = mesh(
    shadowGeo,
    new T.MeshBasicMaterial({ map: shade.map, transparent: true, depthWrite: false }),
    g,
  )
  shadow.castShadow = false
  shadow.position.set(-1.35, 0, 6.94)
  function shell(points: number[][], width: number, m: T.Material) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const part = mesh(
      new T.ExtrudeGeometry(shape, {
        depth: width,
        bevelThickness: 0.055,
        bevelSize: 0.055,
        bevelSegments: 4,
      }),
      m,
      car,
    )
    part.position.z = -width / 2
  }
  shell(
    [
      [-2.2, 0.39],
      [-2.16, 0.71],
      [-1.85, 0.85],
      [-1.2, 0.94],
      [1.94, 0.97],
      [2.2, 0.84],
      [2.2, 0.45],
      [1.94, 0.32],
      [-2, 0.32],
    ],
    1.61,
    red,
  )
  const windshield = painted(
    256,
    128,
    (c) => {
      const tint = c.createLinearGradient(0, 0, 0, 128)
      ;['#152133', '#344b62', '#65788a', '#34403c', '#202326'].forEach((v, i) =>
        tint.addColorStop(i / 4, v),
      )
      c.fillStyle = tint
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 180; i++) {
        c.fillStyle = '#1926283b'
        c.beginPath()
        c.arc(rand() * 256, 97 + rand() * 30, rand() * 22, 0, Math.PI * 2)
        c.fill()
      }
    },
    '#344552',
  )
  // Extruded faces use model-space UVs.
  windshield.map!.repeat.set(0.31, 1.64)
  windshield.map!.offset.set(0.45, -1.47)
  shell(
    [
      [-1.27, 0.92],
      [-0.58, 1.37],
      [-0.31, 1.43],
      [0.57, 1.41],
      [0.85, 1.34],
      [1.56, 0.94],
    ],
    1.39,
    windshield,
  )
  box(1.19, 0.075, 1.48, 0.06, 1.47, 0, red, car)
  const hub = painted(
    256,
    256,
    (c) => {
      const steel = c.createLinearGradient(0, 0, 80, 256)
      steel.addColorStop(0, '#e1e3e3')
      steel.addColorStop(1, '#716e69')
      c.fillStyle = steel
      c.fillRect(0, 0, 256, 256)
      c.translate(128, 128)
      for (let j = 0; j < 10; j++) {
        c.rotate(Math.PI / 5)
        c.fillStyle = '#343233'
        c.beginPath()
        c.ellipse(0, 84, 14, 24, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = '#777776'
      c.beginPath()
      c.arc(0, 0, 32, 0, Math.PI * 2)
      c.fill()
    },
    '#999997',
  )
  for (const side of [-1, 1]) {
    for (const [x, a, l] of [
      [-0.94, -0.98, 0.88],
      [0.07, 0.04, 0.55],
      [1.13, 1, 0.87],
    ])
      box(0.075, l, 0.09, x, 1.19, 0.75 * side, red, car).rotation.z = a
    for (const x of [-1.45, 1.43]) {
      const cap = mesh(new T.CircleGeometry(0.21, 32), hub, car)
      cap.position.set(x, 0.36, 0.929 * side)
      cap.rotation.y = side < 0 ? Math.PI : 0
      for (const [r, d, m] of [
        [0.346, 0.25, rubber],
        [0.216, 0.27, chrome],
        [0.091, 0.284, slate],
      ] as const) {
        const wheel = mesh(new T.CylinderGeometry(r, r, d, 32), m, car)
        wheel.position.set(x, 0.36, 0.78 * side)
        wheel.rotation.x = Math.PI / 2
      }
    }
    box(3.84, 0.045, 0.02, 0, 0.91, 0.866 * side, red, car)
    box(2.27, 0.048, 0.03, 0, 0.342, 0.865 * side, rubber, car)
    for (const x of [-1.03, 0.04, 1.05]) box(0.012, 0.49, 0.015, x, 0.621, 0.866 * side, dark, car)
    for (const x of [-0.21, 0.88]) box(0.17, 0.032, 0.04, x, 0.83, 0.87 * side, dark, car)
    box(0.32, 0.14, 0.24, -2.05, 0.74, 0.735 * side, ivory, car)
    box(0.18, 0.22, 0.21, 2.1, 0.78, 0.76 * side, flat('#e73122'), car)
    box(0.18, 0.1, 0.19, -0.99, 1, 0.87 * side, red, car)
  }
  board(3.47, 1.32 + drop + yardHeight(5.75), 5.75, 0.85, 1.1, '#448e81', [
    'ИНФОРМАЦИЯ',
    'ДЛЯ',
    'ПОКУПАТЕЛЕЙ',
  ])
  block(3.47, 5.6, 0.24, 0.24)
  return g
}
