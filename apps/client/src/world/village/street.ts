import { elevation } from './terrain'
import type { VillageKit, BoxArgs } from './types'
import * as T from 'three'

export function street({
  scene,
  mesh,
  box,
  mat,
  flat,
  buildings,
  obstacles,
}: Pick<VillageKit, 'scene' | 'mesh' | 'box' | 'mat' | 'flat' | 'buildings' | 'obstacles'>) {
  let seed = 365
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const g = new T.Group()
  scene.add(g)
  g.position.set(19, 0, -15)
  g.rotation.y = 0.43 - Math.PI / 2
  const footprint = { x: 19, z: -15, angle: g.rotation.y, w: 7.6, d: 8 }
  buildings.push(footprint)
  obstacles.push(footprint)
  const add = (...args: BoxArgs) => box(...args, g)
  const pine = mat('#65a563', 'wood', 1),
    trim = flat('#ece0c4')
  add(7.6, 3, 8, 0, 1.5, 0, pine)
  add(7.72, 0.24, 8.12, 0, 0.12, 0, mat('#726d5d', 'road'))
  add(7.8, 0.14, 8.2, 0, 2.95, 0, trim)
  // Individual folded metal sheets converge at the apex.
  const metal = ['#994c33', '#a05640', '#904934', '#97523e', '#9e5c46'].map(flat)
  const seam = flat('#673826')
  for (let i = 0; i < 4; i++) {
    const side = new T.Group()
    g.add(side)
    side.rotation.y = (i * Math.PI) / 2
    const half = i % 2 ? 4.22 : 4.04,
      depth = i % 2 ? 4.04 : 4.22
    const peak = new T.Vector3(0, 5.47, 0)
    for (let j = 0; j < 14; j++) {
      const a = new T.Vector3(half * (j / 7 - 1), 3, depth)
      const b = new T.Vector3(half * ((j + 1) / 7 - 1), 3, depth)
      const geo = new T.BufferGeometry().setFromPoints([a, b, peak])
      geo.computeVertexNormals()
      mesh(geo, metal[Math.floor(rand() * 5)], side)
      const rib = box(0.026, 0.035, peak.distanceTo(a), 0, 0, 0, seam, side)
      rib.position.lerpVectors(a, peak, 0.5)
      rib.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), peak.clone().sub(a).normalize())
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const c = canvas.getContext('2d')!
  c.fillStyle = '#387c71'
  c.fillRect(0, 0, 1024, 384)
  c.fillStyle = '#efe6cb'
  c.fillRect(6, 6, 1012, 61)
  c.fillStyle = '#a14632'
  c.textAlign = 'center'
  c.font = 'bold 44px Georgia'
  c.fillText('ЛОЙМА', 512, 51)
  for (let i = 0; i < 14; i++) {
    c.save()
    c.translate(13 + (i % 7) * 144, 79 + Math.floor(i / 7) * 150)
    c.fillStyle = '#f6f1dc'
    c.fillRect(0, 0, 133, 140)
    c.fillStyle = '#8cc6df'
    c.fillRect(6, 6, 121, 82)
    c.fillStyle = '#649050'
    c.fillRect(6, 59, 121, 29)
    for (let k = 0; k < 8; k++) {
      c.fillStyle = k % 2 ? '#3b6441' : '#578444'
      c.beginPath()
      c.arc(17 + rand() * 99, 55, 6 + rand() * 10, 0, 7)
      c.fill()
    }
    c.fillStyle = i % 2 ? '#e7cc98' : '#ad714a'
    c.fillRect(36, 47, 56, 28)
    c.fillStyle = '#70463a'
    c.beginPath()
    c.moveTo(29, 48)
    c.lineTo(60, 26)
    c.lineTo(99, 48)
    c.fill()
    c.fillStyle = '#344744'
    for (let j = 0; j < 4; j++) c.fillRect(10, 96 + j * 10, 74 + rand() * 38, 3)
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  add(5.9, 2.29, 0.1, 0, 1.57, 4.07, trim)
  add(5.8, 2.19, 0.04, 0, 1.57, 4.15, new T.MeshStandardMaterial({ map }))
  // Spruce with tiered, drooping boughs.
  const fir = new T.Group()
  scene.add(fir)
  fir.position.set(31, elevation(31, 3.8), 3.8)
  obstacles.push({ x: fir.position.x, z: fir.position.z, w: 0.52, d: 0.52, angle: 0 })
  mesh(new T.CylinderGeometry(0.035, 0.21, 11, 10), seam, fir).position.y = 5.5
  const v = [],
    colors = []
  for (let i = 0; i < 370; i++) {
    const f = i / 370,
      y = 1.1 + f * 10,
      a = i * 2.4,
      len = (1 - f) * 2.9 * (0.55 + rand() * 0.45) + 0.06
    const point = (t: number, w: number, h: number) => [
      Math.cos(a) * len * t - Math.sin(a) * w,
      y + len * (h - 0.32 * t + 0.39 * t ** 4),
      Math.sin(a) * len * t + Math.cos(a) * w,
    ]
    for (let j = 0; j < 24; j++) {
      const t = j / 24,
        w = (1 - t) * len * (rand() - 0.5) * 0.69
      v.push(
        ...point(t, 0, 0.01),
        ...point(t + 0.19, w, -rand() * 0.12),
        ...point(t + 0.13, 0, 0.06),
      )
      const b = 0.43 + rand() * 0.62
      for (const k of [0.55, 1, 0.85]) colors.push(0.085 * b * k, 0.18 * b * k, 0.037 * b * k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), fir)
}

export function roadSurface() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 2048
  const ctx = c.getContext('2d')!,
    pixels = ctx.createImageData(c.width, c.height)
  let seed = 414
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const i = 4 * (y * c.width + x),
        edge = Math.abs(x - 512) / 512
      const value =
        183 -
        42 * Math.exp(-(((Math.abs(edge - 0.49) - 0.22) * 18) ** 2)) +
        (rand() - 0.5) * 42 +
        6 * Math.cos(x * 0.023 + Math.sin(y * 0.009)) +
        17 * edge ** 8
      pixels.data[i] = value - 9
      pixels.data[i + 1] = value
      pixels.data[i + 2] = value + 10
      pixels.data[i + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 18000; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#33282139' : '#fbf8de49'
    ctx.fillRect(rand() * 1024, rand() * 2048, rand() * 4, rand() * 5)
  }
  for (let i = 0; i < 24; i++) {
    let x = rand() * 1024,
      y = rand() * 2048
    ctx.beginPath()
    ctx.moveTo(x, y)
    const slope = rand() * 8 - 4
    for (let j = 0; j < 35; j++) {
      x += slope + rand() * 12 - 6
      y += rand() * 9
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = 0.6 + rand() * 1.7
    ctx.strokeStyle = '#45372b77'
    ctx.stroke()
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(6 / 6.6, 0.45)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  map.userData.base = '#a29c90'
  return map
}
