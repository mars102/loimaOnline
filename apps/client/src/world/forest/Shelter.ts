import * as T from 'three'
import { forestStartZ } from '@loima/shared'

// The open side faces the trail (+X).
export function blocksShelter(x: number, z: number, r: number) {
  const side = Math.abs(z - forestStartZ)
  return (
    (Math.abs(x + 5.25) < 0.36 + r && side < 1.85 + r) ||
    (Math.abs(x + 4.4) < 1.17 + r && Math.abs(side - 1.72) < 0.09 + r)
  )
}
export function shelter(scene: T.Scene) {
  const frame = new T.Group()
  frame.name = 'Навес у начала тропы'
  frame.position.set(-4.4, 0, forestStartZ)
  scene.add(frame)
  const oak = 0x815137,
    cedar = 0xbf8051,
    snow = 0xe6f3ff,
    green = 0x17453e
  const mats = new Map<number, T.MeshStandardMaterial>()
  const cube = new T.BoxGeometry()
  function board(color: number, x: number, y: number, z: number, w: number, h: number, l: number) {
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color }))
    const box = new T.Mesh(cube, mats.get(color))
    box.position.set(x, y, z)
    box.scale.set(w, h, l)
    box.castShadow = box.receiveShadow = true
    frame.add(box)
    return box
  }
  for (const side of [-1, 1]) {
    for (const x of [-1, 1]) board(oak, x, 1.26, side * 1.72, 0.16, 2.7, 0.16)
    board(cedar, 0, 1.02, side * 1.72, 2.18, 0.15, 0.12)
    board(oak, -0.84, 0.25, side * 1.32, 0.42, 0.52, 0.14)
    board(cedar, -0.82, 0.52, side * 0.73, 0.52, 0.11, 1.44)
    board(green, 0, 2.44, side * 1.72, 2.36, 0.21, 0.18)
  }
  for (let i = 0; i < 11; i++)
    board(i % 2 ? oak : cedar, -1.06, 0.22 + i * 0.196, 0, 0.1, 0.18, 3.54)
  for (const [y, h, c] of [
    [2.61, 0.14, green],
    [2.76, 0.17, snow],
  ])
    board(c, 0, y, 0, 2.8, h, 4.14).rotation.z = 0.15
  board(0xffcc75, 0.72, 2.27, 0, 0.18, 0.28, 0.18)
  const lamp = new T.PointLight(0xffbb60, 6, 5)
  lamp.position.set(0.66, 2.1, 0)
  frame.add(lamp)
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#153831'
  ctx.fillRect(0, 0, 768, 144)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffdf95'
  ctx.font = 'bold 60px Arial'
  ctx.fillText('НАЧАЛО ТРОПЫ', 384, 65)
  ctx.fillStyle = '#ecfff9'
  ctx.font = '34px Arial'
  ctx.fillText('ТЕЛЕФОН  ·  ЗАБРАТЬ У НАВЕСА', 384, 117)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(3.35, 0.63), new T.MeshBasicMaterial({ map }))
  sign.rotation.y = Math.PI / 2
  sign.position.set(1.11, 2.44, 0)
  frame.add(sign)
}
