import { climate } from '../Weather'
import { createLyokhaHead } from '../../entities/LyokhaHead'
import { decorate } from './holidays'
import * as T from 'three'

export const doorZ = -82
export const clearing = (x: number, z: number) =>
  Math.hypot(x, z - doorZ) < 10 || (x > -16 && x < -3 && z > doorZ - 13 && z < doorZ + 4)

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map })
}

export function createCabin(forest: T.Scene, x: number, voiceUrl: string) {
  const outside = new T.Group(),
    room = new T.Scene()
  outside.position.set(x, 0, doorZ)
  forest.add(outside)
  const wood = paint(512, 512, (c) => {
    c.fillStyle = '#be9066'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 24000; i++) {
      c.save()
      c.translate(Math.random() * 512, Math.random() * 512)
      c.rotate(Math.random() * Math.PI)
      c.fillStyle = i % 2 ? '#663c1a36' : '#fff0c336'
      c.fillRect(0, 0, 14, 3)
      c.restore()
    }
  })
  const cube = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 24, 16)
  function add(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: number | T.Material,
    a: number,
    b: number,
    c: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(
      geo,
      typeof color !== 'number' ? color : new T.MeshStandardMaterial({ color }),
    )
    m.scale.set(w, h, d)
    m.position.set(a, b, c)
    parent.add(m)
    return m
  }
  const box = (
    parent: T.Object3D,
    ...args: [number | T.Material, number, number, number, number, number, number]
  ) => add(parent, cube, ...args)
  const oval = (
    parent: T.Object3D,
    ...args: [number | T.Material, number, number, number, number, number, number]
  ) => add(parent, sphere, ...args)
  const cylinder = (
    parent: T.Object3D,
    color: number | T.Material,
    a: number,
    b: number,
    c: number,
    r: number,
    h: number,
  ) => add(parent, new T.CylinderGeometry(1, 1, 1, 32), color, a, b, c, r, h, r)
  const white = 0xe6edf7,
    brown = 0x5b3827
  box(outside, wood, -0.65, 1.3, -2.25, 5.6, 2.6, 4.5)
  box(outside, brown, -0.65, 2.64, -2, 6.3, 0.16, 5.6)
  box(outside, white, -0.65, 2.84, -2, 6.34, 0.26, 5.65)
  const pane = new T.MeshStandardMaterial({ color: 0x856852, emissive: 0xffae52 })
  box(outside, brown, -1.92, 1.59, 0.05, 1.64, 1.15, 0.12)
  box(outside, pane, -1.92, 1.59, 0.12, 1.49, 1.02, 0.04)
  box(outside, brown, -1.92, 1.59, 0.16, 0.055, 1.04, 0.05)
  box(outside, brown, -1.92, 1.59, 0.16, 1.5, 0.055, 0.05)
  box(outside, white, -1.92, 1.02, 0.15, 1.76, 0.085, 0.34)
  const hinge = new T.Group()
  outside.add(hinge)
  hinge.position.set(-0.52, 0, 0.06)
  box(outside, 0x211c19, 0, 1.16, 0.012, 1.02, 2.32, 0.022)
  box(hinge, white, 0.52, 1.16, 0, 1.04, 2.32, 0.1)
  box(hinge, 0x15181c, 0.52, 1.49, 0.06, 0.83, 1.39, 0.035)
  box(hinge, white, 0.88, 1.13, 0.11, 0.04, 0.32, 0.06)
  function openDoor(amount: number) {
    hinge.rotation.y = -amount * 1.67
  }
  box(outside, brown, 0, 0.07, 0.29, 1.3, 0.14, 0.62)
  for (let i = 0; i < 5; i++) {
    box(outside, brown, -2.38, i * 0.14 + 0.1, 0.44, 1.93, 0.12, 0.69)
    box(outside, white, -2.38, i * 0.14 + 0.17, 0.44, 1.97, 0.055, 0.72)
  }
  const glow = new T.PointLight(0xffcc88, 5, 6)
  glow.position.set(0, 2.25, 1.2)
  outside.add(glow)

  room.background = new T.Color(brown)
  room.add(new T.HemisphereLight(0xffedd7, 0x92755f, 1.1))
  const light = new T.PointLight(0xffdfb8, 6, 6)
  light.position.set(-0.6, 2.16, 0.85)
  room.add(light)
  for (const s of [-1, 1]) {
    box(room, wood, 0, 1.3, s < 0 ? -2.15 : 3.35, 5.6, 2.6, 0.1)
    box(room, wood, s * 2.8, 1.3, 0.6, 0.1, 2.6, 5.6)
  }
  box(room, brown, 0, 0, 0.6, 5.6, 0.1, 5.6)
  box(room, wood, 0, 2.6, 0.6, 5.6, 0.1, 5.6)
  // Pine boards and exposed beams.
  const pine = paint(1024, 256, (c) => {
    c.fillStyle = '#ab744a'
    c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 1100; i++) {
      const y = Math.random() * 256
      c.strokeStyle = i % 2 ? '#49201624' : '#ffce8522'
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(340, y + Math.sin(y * 0.08) * 14, 650, y - 10, 1024, y + 4)
      c.stroke()
    }
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#45251788'
      c.beginPath()
      c.ellipse(Math.random() * 1024, Math.random() * 256, 18, 6, 0, 0, 7)
      c.fill()
    }
  })
  for (let i = 0; i < 17; i++) {
    if (i < 13) box(room, pine, 0, 0.1 + i * 0.2, -2.085, 5.55, 0.194, 0.04)
    box(room, pine, 0, 0.048, -2 + i * 0.33, 5.55, 0.04, 0.323)
  }
  for (const s of [-1, 1]) {
    box(room, brown, s * 2.6, 1.3, -1.98, 0.18, 2.6, 0.18)
    box(room, brown, 0, 2.44, s * 1.57, 5.6, 0.19, 0.16)
  }
  const view = paint(512, 384, (c) => {
    c.fillStyle = '#91b3da'
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * 512,
        y = 240 + i * 2
      for (let j = 0; j < 6; j++) {
        const w = 12 + j * 6,
          h = y - 250 + j * 37
        c.fillStyle = i < 22 ? '#567390' : '#254758'
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x - w, h + 76)
        c.lineTo(x + w, h + 76)
        c.fill()
        c.fillStyle = '#dae9fa'
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x - w * 0.92, h + 64)
        c.lineTo(x + w * 0.92, h + 64)
        c.fill()
      }
    }
    c.fillStyle = '#d5e8ff'
    c.fillRect(0, 325, 512, 59)
    for (let i = 0; i < 400; i++) c.fillRect(Math.random() * 512, Math.random() * 384, 2, 2)
  })
  const windowMat = new T.MeshBasicMaterial({ map: view.map })
  box(room, pine, 0, 0.95, -1.83, 1.83, 0.08, 0.33)
  const door = new T.Group()
  door.rotation.y = Math.PI
  door.position.z = 1.2
  room.add(door)
  box(door, brown, 0, 1.14, -2, 1.18, 2.28, 0.13)
  box(door, white, 0, 1.12, -1.92, 1.03, 2.14, 0.08)
  box(door, windowMat, 0, 1.48, -1.87, 0.86, 1.21, 0.04)
  box(door, 0x293438, -0.38, 1.02, -1.81, 0.18, 0.04, 0.09)
  const exit = paint(256, 80, (c) => {
    c.fillStyle = '#14654c'
    c.fillRect(0, 0, 256, 80)
    c.fillStyle = '#fff'
    c.font = 'bold 49px Arial'
    c.fillText('ВЫХОД', 28, 58)
  })
  box(door, new T.MeshBasicMaterial({ map: exit.map }), 0, 1.85, -1.83, 0.62, 0.19, 0.02)

  const iron = 0x2d3034
  cylinder(room, iron, -1.68, 1.66, -1.47, 0.112, 1.85)
  box(room, iron, -1.68, 0.5, -1.47, 0.78, 0.85, 0.67)
  box(room, 0x141619, -1.68, 0.5, -1.11, 0.61, 0.6, 0.07)
  box(room, new T.MeshBasicMaterial({ color: 0xff8626 }), -1.68, 0.48, -1.06, 0.46, 0.32, 0.05)
  for (let i = -2; i <= 2; i++) box(room, iron, -1.68 + i * 0.1, 0.49, -1.02, 0.024, 0.38, 0.04)
  const fire = new T.PointLight(0xff691f, 1.4, 3)
  fire.position.set(-1.68, 0.52, -0.92)
  room.add(fire)
  cylinder(room, iron, -1.02, 1.98, -0.38, 0.014, 1.24)
  cylinder(room, iron, -1.02, 1.88, -0.38, 0.18, 0.075)
  oval(room, new T.MeshBasicMaterial({ color: 0xffe6a1 }), -1.02, 1.79, -0.38, 0.092, 0.116, 0.092)
  for (const s of [-1, 1]) {
    box(room, brown, s * 0.8, 0.39, 0.39, 0.085, 0.78, 0.085)
    box(room, brown, s * 0.8, 0.39, -0.29, 0.085, 0.78, 0.085)
  }
  cylinder(room, 0x979fa6, -0.73, 1.005, 0.06, 0.076, 0.42)
  cylinder(room, 0x94251c, -0.73, 1.238, 0.06, 0.077, 0.055)
  cylinder(room, white, 0.66, 0.864, 0.08, 0.084, 0.144)
  cylinder(room, 0x48291c, 0.66, 0.938, 0.08, 0.072, 0.004)
  add(room, new T.TorusGeometry(0.038, 0.008, 8, 24), white, 0.755, 0.869, 0.08, 1.25, 1.3, 1.3)
  box(room, brown, 0, 1.55, -2, 1.62, 1.14, 0.14)
  box(room, windowMat, 0, 1.55, -1.92, 1.49, 1.02, 0.04)
  box(room, brown, 0, 1.55, -1.88, 0.06, 1.1, 0.05)
  box(room, brown, 0, 1.55, -1.88, 1.5, 0.06, 0.05)
  for (let i = 0; i < 6; i++) box(room, pine, 0, 0.74, -0.35 + i * 0.175, 1.92, 0.1, 0.173)
  box(room, brown, 0, 0.46, -0.69, 1.44, 0.1, 0.44)
  const skin = 0xd29974,
    coat = 0x354037
  oval(room, coat, 0, 0.9, -0.64, 0.32, 0.47, 0.23)
  for (const s of [-1, 1]) {
    oval(room, coat, s * 0.16, 0.56, -0.52, 0.14, 0.13, 0.31)
    oval(room, coat, s * 0.16, 0.31, -0.27, 0.1, 0.29, 0.12)
  }
  const { face, animate: animateFace } = createLyokhaHead()
  face.position.set(0, 1.4, -0.54)
  for (const s of [-1, 1]) {
    box(room, 0x263628, s * 0.145, 1.08, -0.437, 0.113, 0.108, 0.024)
    box(room, 0x576749, s * 0.145, 1.128, -0.418, 0.125, 0.035, 0.02)
    oval(room, 0xb59c66, s * 0.145, 1.122, -0.407, 0.012, 0.012, 0.005)
  }
  room.add(face)
  box(room, 0x1e2724, 0, 1.02, -0.407, 0.025, 0.42, 0.015)
  box(room, 0x9c9885, 0, 1.02, -0.397, 0.006, 0.41, 0.008)
  for (let i = 0; i < 4; i++) oval(room, 0x414f43, 0, 0.86 + i * 0.093, -0.619, 0.301, 0.083, 0.207)
  const sleeve = oval(room, coat, 0, 0, 0, 0.095, 1, 0.095)
  const shoulder = new T.Vector3(-0.25, 1.16, -0.6)
  const hand = new T.Group()
  room.add(hand)
  oval(hand, skin, 0, 0, 0, 0.048, 0.067, 0.058)
  for (let i = 0; i < 4; i++) {
    oval(hand, skin, 0.044, 0.037 - i * 0.023, 0.046, 0.048, 0.013, 0.016)
    oval(room, skin, 0.24 + i * 0.028, 0.838, -0.013, 0.015, 0.019, 0.062)
  }
  oval(hand, skin, 0.04, 0.05, -0.036, 0.043, 0.019, 0.023)
  oval(room, coat, 0.28, 1, -0.38, 0.096, 0.106, 0.315).rotation.x = 0.4
  oval(room, skin, 0.29, 0.86, -0.077, 0.083, 0.061, 0.084)
  const glass = new T.MeshStandardMaterial({
    color: 0xc2e6ff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.14,
    depthWrite: false,
  })
  const bottle = new T.Group()
  room.add(bottle)
  cylinder(bottle, glass, 0, 0, 0, 0.058, 0.246)
  oval(bottle, glass, 0, 0.12, 0, 0.058, 0.044, 0.058)
  cylinder(bottle, glass, 0, 0.2, 0, 0.024, 0.125)
  const label = paint(384, 256, (c) => {
    c.fillStyle = '#f7fcff'
    c.fillRect(0, 0, 384, 256)
    c.textAlign = 'center'
    c.fillStyle = '#173765'
    c.font = 'bold 66px Arial'
    c.fillText('ТАЛКА', 192, 94)
    c.font = '25px Arial'
    c.fillText('В О Д К А', 192, 37)
    c.fillStyle = '#759fcc'
    c.fillRect(0, 114, 384, 79)
    for (let i = 0; i < 28; i++) {
      c.beginPath()
      c.moveTo(i * 15, 117 + 24 * Math.sin(i))
      c.lineTo(i * 15 - 16, 192)
      c.lineTo(i * 15 + 16, 192)
      c.fillStyle = i % 2 ? '#416391' : '#dcefff'
      c.fill()
    }
    c.fillStyle = '#173765'
    c.fillText('СИБИРЬ', 192, 231)
  })
  add(
    bottle,
    new T.CylinderGeometry(1, 1, 1, 32, 1, true, -1.36, 2.72),
    label,
    0,
    0,
    0,
    0.059,
    0.19,
    0.059,
  )
  const liquid: T.Mesh[] = [],
    rim = new T.TorusGeometry(0.038, 0.003, 8, 28)
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.14
    cylinder(room, glass, a, 0.843, 0.2, 0.038, 0.105)
    add(room, rim, white, a, 0.896, 0.2, 1, 1, 1).rotation.x = Math.PI / 2
    liquid.push(cylinder(room, 0xaacadd, a, 0.8, 0.2, 0.034, 0.001))
  }
  const stream = cylinder(room, 0xceeaff, 0, 1, 0.2, 0.004, 0.1)
  const doorDecor = new T.Group()
  hinge.add(doorDecor)
  doorDecor.position.set(0.52, 0, -0.06)
  const twinkle = decorate(outside, doorDecor, room, box, oval, cylinder)
  const voice = new Audio(voiceUrl)
  voice.preload = 'auto'
  let failed = false
  let time = 0
  function start() {
    time = 0
    voice.currentTime = 0
    failed = false
    voice.play().catch((error) => {
      if (error.name !== 'AbortError') failed = true
    })
  }
  function animate(dt: number) {
    time += dt
    twinkle(time)
    fire.intensity = 1.5 + 0.18 * Math.sin(time * 11) + 0.09 * Math.sin(time * 19)
    face.position.y = 1.4 + 0.006 * Math.sin(time * 2.35)
    face.rotation.y = 0.095 * Math.sin(time * 1.6)
    face.rotation.x = 0.06 + 0.09 * Math.sin(time * 1.8)
    animateFace(time, time > 1.3 && time < 3.6)
    const t = Math.max(0, (time - 1) / 1.35),
      i = Math.min(4, Math.floor(t)),
      phase = Math.min(1, t - i)
    const smooth = T.MathUtils.smoothstep
    const tilt = smooth(phase, 0, 0.24) - smooth(phase, 0.78, 1)
    const target = (i - 2 + smooth(phase, 0.82, 1) * (i < 4 ? 1 : 0)) * 0.14
    const angle = -2.03 * tilt
    bottle.rotation.z = angle
    bottle.position.set(target + 0.263 * Math.sin(angle), 1.11 - 0.08 * tilt, 0.2)
    hand.position.copy(bottle.position)
    hand.position.x -= 0.081
    sleeve.position.lerpVectors(shoulder, hand.position, 0.5)
    sleeve.scale.y = shoulder.distanceTo(hand.position) * 0.51
    sleeve.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      hand.position.clone().sub(shoulder).normalize(),
    )
    stream.visible = phase >= 0.24 && phase <= 0.78
    stream.position.set(target, 0.898, 0.2)
    stream.scale.y = 0.045
    liquid.forEach((m, j) => {
      m.scale.y = 0.001 + 0.079 * smooth(t - j, 0.24, 0.78)
      m.position.y = 0.798 + m.scale.y / 2
    })
    if (failed) return 'Нажмите «Повторить реплику»'
    return time < 1.3
      ? 'В лесной будке'
      : time < 3.8
        ? '«Всех с пятницей!»'
        : t < 5
          ? 'Талка · ' + Math.min(5, Math.floor(t + 0.22)) + ' / 5'
          : 'Квест пройден · Выход за спиной'
  }
  function windowLight() {
    const darkness = 1 - climate.day.value
    pane.emissiveIntensity = 0.18 + darkness * 1.6
    glow.intensity = 5 + darkness * 4
    glow.position.x = -0.8 * darkness
  }
  return { room, start, animate, openDoor, windowLight, stop: () => voice.pause() }
}
