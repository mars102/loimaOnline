import type { Fish } from '../../systems/Hunt'
import { fishing } from './Fishing'
import * as T from 'three'
import { outdoorAudio } from '../../systems/MovementAudio'
export const lakeX = -39,
  lakeZ = -52
export const lakeDistance = (x: number, z: number) => Math.hypot(x - lakeX, z - lakeZ)
export const shore = (x: number, z: number) =>
  lakeDistance(x, z) < 20 || (x > -25 && x < -3 && Math.abs(z - lakeZ) < 3)
export function crack(distant = false) {
  const ctx = outdoorAudio()
  if (!ctx) return
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.65), ctx.sampleRate)
  const data = b.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate
    data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 9) * (1 + 0.4 * Math.sin(t * 84))
  }
  const s = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  s.buffer = b
  filter.frequency.value = distant ? 340 : 1700
  gain.gain.value = distant ? 0.42 : 0.85
  s.connect(filter).connect(gain).connect(ctx.destination)
  s.start()
}
export function lake(scene: T.Scene) {
  const sign = new T.Group()
  scene.add(sign)
  sign.position.set(-5, 0, -49)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#153e41'
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = '#ffeda6'
  ctx.font = 'bold 76px sans-serif'
  ctx.fillText('← ОЗЕРО', 32, 90)
  const board = new T.Mesh(
    new T.BoxGeometry(2.5, 0.65, 0.1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas) }),
  )
  board.position.y = 2
  sign.add(board)
  const post = new T.Mesh(
    new T.BoxGeometry(0.14, 2, 0.14),
    new T.MeshLambertMaterial({ color: 0x73543a }),
  )
  post.position.y = 1
  sign.add(post)
  const root = new T.Group()
  root.name = 'Лесное озеро'
  scene.add(root)
  root.position.set(lakeX, 0.033, lakeZ)
  function mesh(parent: T.Group, g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: 0.43 }))
    parent.add(m)
    m.position.set(x, y, z)
    return m
  }
  function disk(r: number, c: number, x: number, z: number, y: number) {
    const m = mesh(root, new T.CircleGeometry(r, 64), c, x, y, z)
    m.rotation.x = -Math.PI / 2
    return m
  }
  const ice = disk(18, 0x6799ac, 0, 0, 0)
  ice.material.transparent = true
  ice.material.opacity = 0.79
  ice.material.depthWrite = false
  disk(18, 0x194056, 0, 0, -0.024)
  const bubbles: number[] = [],
    lines: number[] = []
  let seed = 221
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 190; i++) {
    const a = random() * 6.28,
      r = random() * 16.7
    for (let n = 0; n < 6; n++)
      bubbles.push(Math.sin(a) * r + random() * 0.38, -0.012, Math.cos(a) * r + random() * 0.38)
  }
  const frost = document.createElement('canvas')
  frost.width = frost.height = 1024
  const brush = frost.getContext('2d')!
  brush.fillStyle = '#849fac'
  brush.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 12000; i++) {
    const x = random() * 1024,
      y = random() * 1024
    const rim = Math.hypot(x - 512, y - 512) / 512
    brush.fillStyle = rim > 0.91 ? '#ffffff64' : '#ffffff21'
    brush.beginPath()
    brush.ellipse(x, y, random() * (rim > 0.92 ? 34 : 10), random() * 4, random() * 2, 0, 6.284)
    brush.fill()
  }
  for (let i = 0; i < 80; i++) {
    let x = random() * 1024,
      y = random() * 1024,
      angle = random() * 6.28
    brush.strokeStyle = '#e3f7ff6a'
    brush.lineWidth = random() * 1.7
    brush.beginPath()
    brush.moveTo(x, y)
    for (let n = 0; n < 9; n++) {
      angle += random() - 0.5
      x += Math.cos(angle) * 14
      y += Math.sin(angle) * 14
      brush.lineTo(x, y)
    }
    brush.stroke()
  }
  ice.material.map = new T.CanvasTexture(frost)
  ice.material.color.setHex(0x96bfd2)
  ice.material.map.anisotropy = 4
  const weak = [
    [3, -3],
    [-7, 6],
    [-8, -7],
  ]
  const holes = weak.map(([x, z]) => {
    disk(2.35, 0x315e74, x, z, 0.005)
    for (let i = 0; i < 12; i++) {
      let u = x,
        v = z
      for (let j = 0; j < 5; j++) {
        const a = i * 0.524 + random() * 0.83
        const nx = u + Math.sin(a) * 0.5,
          nz = v + Math.cos(a) * 0.5
        lines.push(u, 0.017, v, nx, 0.017, nz)
        u = nx
        v = nz
      }
    }
    return disk(1.7, 0x061625, x, z, 0.023)
  })
  function coords(arr: number[]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
    return g
  }
  root.add(
    new T.Points(coords(bubbles), new T.PointsMaterial({ color: 0xe6ffff, size: 0.064 })),
    new T.LineSegments(coords(lines), new T.LineBasicMaterial({ color: 0xe3ffff })),
  )
  const gear = fishing(root, weak, crack)
  let stress = 0,
    previous = -1
  function reset() {
    stress = 0
    previous = -1
    gear.reset()
    for (const m of holes) m.visible = false
  }
  reset()
  return {
    reset,
    pose: gear.pose,
    drop: gear.drop,
    release: gear.release,
    get held() {
      return gear.held
    },
    step(
      p: T.Vector3,
      dt: number,
      action: boolean,
      riding: boolean,
      yaw: number,
    ): {
      focus?: T.Vector3
      fall?: boolean
      busy?: boolean
      fish?: Fish
      miss?: boolean
      hint?: string
      label?: string
    } {
      const x = p.x - lakeX,
        z = p.z - lakeZ
      gear.bounce(dt)
      root.visible = Math.hypot(x, z) < 72
      if (riding || Math.hypot(x, z) > 19) gear.drop()
      const index = weak.findIndex(([u, v]) => Math.hypot(x - u, z - v) < 2.13)
      if (index !== previous) {
        stress = 0
        previous = index
        if (index >= 0) crack()
      }
      if (index >= 0) {
        stress += dt
        if (stress > (holes[index].visible ? 0 : riding ? 0.19 : 0.68)) {
          gear.drop()
          holes[index].visible = true
          stress = 0
          crack()
          return { fall: true }
        }
        return { hint: 'Тонкий лёд! Уходи с трещин' }
      }

      if (!riding && Math.hypot(x, z) < 19) {
        const result = gear.step(x, z, yaw, dt, action)
        if (gear.held || result.label || result.busy) return result
      }
      return { hint: Math.hypot(x, z) < 19 ? 'Снасти на восточном берегу · Обходи тёмный лёд' : '' }
    },
  }
}
