import type { VillageKit } from './types'
import * as T from 'three'

export function crossing({
  scene,
  mesh,
  box,
  flat,
  patch,
  metal,
  bank,
}: Pick<VillageKit, 'scene' | 'mesh' | 'box' | 'flat' | 'patch' | 'metal' | 'bank'>) {
  const origin = bank.localToWorld(new T.Vector3(-3.2, 0, 22.5))
  const axis = new T.Group()
  scene.add(axis)
  axis.position.copy(origin)
  axis.rotation.y = 2.18
  function paint(type: string) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    function disk(color: string, x: number, y: number, r: number) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    function triangle(color: string, top: number, bottom: number, inset: number) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(128, top)
      ctx.lineTo(256 - inset, bottom)
      ctx.lineTo(inset, bottom)
      ctx.fill()
    }
    if (type === 'cross') {
      fill('#d7eb30', 0, 0, 256, 256)
      fill('#1747a2', 27, 27, 202, 202)
      triangle('#faf9ee', 35, 215, 33)
      for (let i = 0; i < 5; i++) fill('#191a21', 57 + i * 31, 198, 20, 10)
      disk('#191a21', 138, 106, 11)
      ctx.strokeStyle = '#191a21'
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(135, 123)
      ctx.lineTo(120, 156)
      ctx.lineTo(98, 190)
      ctx.moveTo(120, 156)
      ctx.lineTo(149, 173)
      ctx.lineTo(151, 190)
      ctx.moveTo(103, 149)
      ctx.lineTo(135, 123)
      ctx.lineTo(148, 151)
      ctx.stroke()
    } else if (type === 'speed') {
      disk('#b62525', 128, 128, 127)
      disk('#ffffff', 128, 128, 105)
      ctx.fillStyle = '#252525'
      ctx.font = 'bold 134px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('40', 128, 176)
    } else {
      triangle('#bc2826', 4, 230, 0)
      triangle('#ffffff', 43, 210, 32)
      disk('#212422', 128, 181, 35)
      fill('#ffffff', 70, 181, 116, 25)
      fill('#212422', 66, 175, 124, 8)
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshBasicMaterial({ map, alphaTest: 0.5, side: T.DoubleSide })
  }
  const cross = paint('cross')
  function pole(x: number, d: number, warning = false) {
    box(0.053, 2.65, 0.053, x, 1.31, -d, metal, axis)
    function plate(size: number, y: number, material: T.Material) {
      mesh(new T.PlaneGeometry(size, size), material, axis).position.set(x, y, -d + 0.045)
    }
    if (warning) {
      plate(0.86, 2.64, paint('bump'))
      plate(0.69, 1.85, paint('speed'))
    } else plate(0.91, 2.1, cross)
  }
  pole(-4.96, 4.7)
  pole(4.62, 1.3)
  pole(5, 25, true)
  pole(4.8, 49)
  const stripes = flat('#dfdbbf')
  for (let i = -4; i <= 4; i++) {
    const p = axis.localToWorld(new T.Vector3(i * 0.73, 0, -3.15))
    patch(p.x, p.z, 0.39, 3.55, axis.rotation.y, stripes).position.y = 0.026
  }
}
