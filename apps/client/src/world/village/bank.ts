import { snow } from './winter'
import type { VillageKit, BoxArgs } from './types'
import * as T from 'three'

export function makeBank({
  scene,
  mesh,
  box,
  flat,
  mat,
  sign,
  buildings,
  obstacles,
  concrete,
}: Pick<
  VillageKit,
  'scene' | 'mesh' | 'box' | 'flat' | 'mat' | 'sign' | 'buildings' | 'obstacles' | 'concrete'
>) {
  const g = new T.Group()
  scene.add(g)
  g.position.set(-41.6, 0, -2.8)
  g.rotation.y = 0.52
  const add = (...args: BoxArgs) => box(...args, g)
  function block(x: number, z: number, w: number, d: number) {
    const p = g.localToWorld(new T.Vector3(x, 0, z))
    const b = { x: p.x, z: p.z, w, d, angle: g.rotation.y }
    obstacles.push(b)
    return b
  }
  buildings.push({ ...block(0, 0, 14, 10), label: 'СберБанк' })
  const white = flat('#e5e5da'),
    iron = flat('#34382f'),
    timber = mat('#ae916c', 'wood')
  function surface(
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
    return new T.MeshStandardMaterial({ map, side: T.DoubleSide })
  }
  const brick = surface(
    2240,
    512,
    (c) => {
      c.fillStyle = '#857d6c'
      c.fillRect(0, 0, 2240, 512)
      for (let j = 0; j < 32; j++)
        for (let i = -1; i < 56; i++) {
          const x = i * 40 + (j % 2) * 20,
            y = j * 16
          const blue = [
            [208, 156],
            [368, 156],
            [288, 244],
            [368, 332],
          ].some(([u, v]) => Math.abs(Math.abs(x + 20 - u) + Math.abs(y + 8 - v) * 1.24 - 52) < 17)
          c.fillStyle = blue
            ? '#68849a'
            : ['#c7bdab', '#bdb299', '#c8bea3', '#cbc1a8', '#d1c5ab'][
                Math.abs(17 * i + 31 * j + i * j) % 5
              ]
          c.fillRect(x, y, 38, 14)
        }
      const a = c.createLinearGradient(0, 0, 0, 512)
      a.addColorStop(0, '#1d1914a9')
      a.addColorStop(0.24, '#17150800')
      a.addColorStop(0.8, '#17150800')
      a.addColorStop(1, '#28261689')
      c.fillStyle = a
      c.fillRect(0, 0, 2240, 512)
    },
    '#c8bea3',
  )
  const zinc = surface(
    2048,
    512,
    (c) => {
      for (let x = 0; x < 2048; x += 16) {
        const a = c.createLinearGradient(x, 0, x + 16, 0)
        a.addColorStop(0, '#445973')
        a.addColorStop(0.42, '#ccdae5')
        a.addColorStop(1, '#728fae')
        c.fillStyle = a
        c.fillRect(x, 0, 16, 512)
      }
    },
    '#90a7bf',
  )
  const glass = surface(
    384,
    384,
    (c) => {
      const a = c.createLinearGradient(0, 0, 0, 384)
      ;['#1e2b31', '#729096', '#405541', '#26363b'].forEach((v, i) => a.addColorStop(i / 3, v))
      c.fillStyle = a
      c.fillRect(0, 0, 384, 384)
      for (let x = 0; x < 384; x += 13) {
        c.fillStyle = '#dee5de25'
        c.fillRect(x, 0, 7, 384)
      }
    },
    '#536b69',
  )
  add(14, 0.29, 10, 0, 0.13, 0, concrete)
  add(14, 3, 10, 0, 1.76, 0, brick)
  const end = new T.Shape()
  end.moveTo(-5, 0)
  end.lineTo(0, 2.4)
  end.lineTo(5, 0)
  for (const s of [-1, 1]) {
    const panel = mesh(new T.ShapeGeometry(end), brick, g)
    panel.position.set(s * 7, 3.25, 0)
    panel.rotation.y = (s * Math.PI) / 2
    add(14.62, 0.14, 5.96, 0, 4.54, s * 2.6, snow).rotation.x = s * Math.atan2(2.4, 5.2)
    add(14.55, 0.1, 5.91, 0, 4.42, s * 2.6, zinc).rotation.x = s * Math.atan2(2.4, 5.2)
    add(0.13, 1.86, 2.14, s * 7, 1.62, 0, white)
    add(0.14, 1.68, 1.94, s * 7.02, 1.62, 0, glass)
  }
  add(0.034, 1.64, 0.034, -2.5, 6.42, 0, iron)
  mesh(new T.TorusGeometry(0.23, 0.015, 5, 28), iron, g).position.set(-2.72, 7.02, 0)
  for (const x of [0.48, 4.49]) {
    add(3.12, 1.63, 0.13, x, 1.64, 5.05, white)
    for (let i = -2; i <= 2; i++) add(0.547, 1.45, 0.07, x + i * 0.601, 1.64, 5.14, glass)
    add(3.24, 0.085, 0.35, x, 0.8, 5.14, white)
    add(3.25, 0.09, 0.38, x, 2.55, 5.14, iron)
  }
  add(0.55, 0.38, 0.32, 2.51, 2.21, 5.19, white)
  const fan = mesh(new T.CylinderGeometry(0.15, 0.15, 0.06, 24), iron, g)
  fan.rotation.x = Math.PI / 2
  fan.position.set(2.47, 2.21, 5.36)
  sign('◉ СБЕРБАНК РОССИИ', 2.62, 0.39, 4.45, 2.87, 5.13, g, '#176a59', '#ecf5de')
  const door = -2.65
  add(1.86, 2.61, 0.14, door, 1.58, 5.06, white)
  add(0.94, 2.19, 0.08, door, 1.38, 5.19, iron)
  add(0.75, 2, 0.08, door, 1.4, 5.25, flat('#11191c'))
  add(0.045, 0.35, 0.08, door + 0.31, 1.36, 5.31, white)
  add(2.4, 0.09, 1.49, door, 3.04, 5.61, snow).rotation.x = 0.17
  add(2.38, 0.13, 1.47, door, 2.94, 5.61, zinc).rotation.x = 0.17
  for (const side of [-1, 1]) {
    add(0.21, 2.59, 0.23, door + side, 1.55, 5.95, white)
    const flag = new T.Group()
    g.add(flag)
    flag.position.set(door + side * 0.88, 2.41, 6.1)
    flag.rotation.z = side * 0.16
    const bands = side > 0 ? ['#eeeeea', '#26539c', '#b93431'] : ['#205eb0', '#53a360', '#eeeeea']
    bands.forEach((v, i) => box(0.43, 0.098, 0.03, 0, (1 - i) * 0.098, 0, flat(v), flag))
  }
  for (let i = 0; i < 3; i++)
    add(3.04, 0.105, 1.99 - i * 0.28, door, 0.055 + i * 0.105, 6 - i * 0.14, concrete)
  for (let i = 0; i < 6; i++) add(0.158, 0.065, 8.5, door + (i - 2.5) * 0.167, 0.04, 11.25, timber)
  for (const [x, n] of [
    [-11.65, 4],
    [door + 1, 6],
  ]) {
    const length = n * 2
    block(x + length / 2, 14.4, length, 0.05)
    for (let i = 0; i <= n; i++) {
      add(0.048, 0.83, 0.048, x + i * 2, 0.4, 14.4, iron)
      if (i < n) {
        add(2, 0.035, 0.035, x + i * 2 + 1, 0.78, 14.4, iron)
        for (const s of [-1, 1])
          add(2.11, 0.03, 0.03, x + i * 2 + 1, 0.42, 14.4, iron).rotation.z = s * 0.34
      }
    }
  }
  for (const x of [door - 0.96, door + 0.96]) {
    add(0.54, 0.18, 0.52, x, 0.12, 8.35, concrete)
    for (let i = 0; i < 6; i++) {
      const bloom = mesh(
        new T.IcosahedronGeometry(0.095, 1),
        flat(i % 2 ? '#bc3832' : '#cf6272'),
        g,
      )
      bloom.position.set(x + 0.15 * Math.sin(i), 0.3 + 0.04 * (i % 2), 8.35 + 0.15 * Math.cos(i))
    }
  }
  const woodPole = mat('#786a57', 'wood')
  const poles = [-18, -6.4, 11, 26]
  const wire = new T.LineBasicMaterial({ color: '#3d4147' })
  poles.forEach((x, i) => {
    add(0.15, 6.7, 0.15, x, 3.34, 14, woodPole)
    if (!i) return
    const prev = poles[i - 1]
    const points = Array.from(
      { length: 25 },
      (_, j) =>
        new T.Vector3(prev + ((x - prev) * j) / 24, 6.53 - 0.42 * Math.sin((Math.PI * j) / 24), 14),
    )
    g.add(new T.Line(new T.BufferGeometry().setFromPoints(points), wire))
  })
  return g
}
