import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bottlePrice, canPrice } from '../../systems/Hunt'

export function createShopInterior() {
  const room = new T.Scene()
  room.background = new T.Color(0xe4d9bf)
  room.add(new T.HemisphereLight(0xfff7e7, 0xffd5af, 1.4))
  const lamp = new T.PointLight(0xffefcf, 10, 7)
  lamp.position.set(0, 2.7, -0.7)
  room.add(lamp)
  const daylight = new T.DirectionalLight(0xeafaff, 1.3)
  daylight.position.set(-4, 4, 3)
  room.add(daylight)
  // Batch static fixtures by finish, including the stock on the shelves.
  const parts = new Map<number, T.BufferGeometry[]>()
  function part(g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    if (!parts.has(c)) parts.set(c, [])
    parts.get(c)!.push(g.translate(x, y, z))
    return g
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    part(new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function oval(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    part(new T.SphereGeometry(1, 16, 12).scale(w, h, d), c, x, y, z)
  }
  function tin(c: number, x: number, y: number, z: number, r: number, h: number) {
    part(new T.CylinderGeometry(r, r, h, 12), c, x, y, z)
  }
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = '#15483e',
    fg = '#fff4c9',
    back = false,
  ) {
    const sheet = document.createElement('canvas')
    sheet.width = 512
    sheet.height = Math.round((512 * h) / w)
    const ctx = sheet.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, sheet.height)
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + Math.round(sheet.height * 0.65) + 'px Arial'
    ctx.fillText(text, 256, sheet.height * 0.52, 470)
    const map = new T.CanvasTexture(sheet)
    map.colorSpace = T.SRGBColorSpace
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    )
    panel.position.set(x, y, z)
    if (back) panel.rotation.y = Math.PI
    room.add(panel)
  }
  const pine = 0x9b5931,
    trim = 0x563320,
    green = 0x23584e,
    cream = 0xffefcf,
    metal = 0xa9b1ae
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 14; j++)
      box(
        (i + j) % 2 ? 0xb7ad94 : 0x858f7e,
        i * 0.5 - 2.75,
        -0.03,
        j * 0.5 - 3.25,
        0.497,
        0.06,
        0.497,
      )
  box(cream, 0, 3.15, 0, 6, 0.1, 7)
  for (const s of [-1, 1]) {
    box(0xe8cda3, 0, 1.55, s * 3.55, 6, 3.1, 0.1)
    box(0xe8cda3, s * 3.05, 1.55, 0, 0.1, 3.1, 7)
    box(green, 0, 0.47, s * 3.48, 6, 0.94, 0.06)
    box(green, s * 2.98, 0.47, 0, 0.06, 0.94, 7)
    box(pine, s * 2.95, 0.96, 0, 0.1, 0.07, 7)
    box(cream, 0, 3.06, s * 1.6, 2.2, 0.07, 0.35)
    // Side displays, with a clear aisle to the front door.
    box(trim, s * 2.89, 1.1, 0.5, 0.13, 2.2, 3.6)
    for (let i = 0; i < 5; i++) {
      const y = 0.18 + 0.49 * i
      box(pine, s * 2.7, y, 0.5, 0.5, 0.06, 3.6)
      if (i === 4) continue
      for (let j = 0; j < 14; j++) {
        const z = -1.13 + j * 0.25
        const color = [0xbe5531, 0x346080, 0xd19332, green][(i + Math.floor(j / 4)) % 4]
        box(color, s * 2.67, y + 0.19, z, 0.26, 0.32, 0.205)
        box(cream, s * 2.535, y + 0.21, z, 0.018, 0.105, 0.15)
      }
    }
  }
  box(trim, 0, 1.18, 3.42, 1.46, 2.36, 0.13)
  box(green, 0, 1.13, 3.33, 1.25, 2.26, 0.08)
  box(0xbde2ee, 0, 1.53, 3.28, 1.02, 1.14, 0.04)
  box(cream, 0, 1.55, 3.24, 0.05, 1.15, 0.04)
  box(0xe6b365, -0.48, 0.93, 3.19, 0.06, 0.28, 0.1)
  label('ВЫХОД', 0, 2.56, 3.38, 1.07, 0.27, undefined, undefined, true)
  box(0x584437, 0, 0.01, 2.69, 1.64, 0.02, 1.08)
  box(trim, 0, 1.2, -3.31, 5.6, 2.4, 0.22)
  for (let i = 0; i < 5; i++) {
    const y = 0.54 + i * 0.43
    box(pine, 0, y, -3.09, 5.6, 0.06, 0.39)
    if (i === 4) continue
    for (let j = 0; j < 29; j++) {
      const x = (j - 14) * 0.19
      if (i % 2 === 0) {
        tin(green, x, y + 0.16, -3.05, 0.069, 0.26)
        tin(green, x, y + 0.33, -3.05, 0.03, 0.1)
        tin(cream, x, y + 0.15, -3.05, 0.07, 0.1)
      } else {
        tin(metal, x, y + 0.13, -3.05, 0.081, 0.2)
        tin(j % 6 < 3 ? 0xad3f27 : 0xd2912b, x, y + 0.13, -3.05, 0.083, 0.15)
      }
    }
  }
  label('Л О Й М А   •   Л А В К А', 0, 2.62, -3.28, 2.65, 0.43)
  box(green, 0, 0.49, -1.45, 5.5, 0.98, 0.78)
  for (let i = -13; i <= 13; i++) box(0x32665c, i * 0.2, 0.49, -1.05, 0.187, 0.88, 0.04)
  box(trim, 0, 0.99, -1.45, 5.6, 0.1, 0.93)
  box(pine, 0, 1.045, -1.45, 5.62, 0.04, 0.94)
  box(0x302d28, -1, 1.21, -1.47, 0.45, 0.29, 0.35)
  label('КАССА', -1, 1.24, -1.29, 0.34, 0.1)
  for (let i = 0; i < 3; i++) {
    const x = -0.59 + i * 0.15
    tin(0xb2d9e3, x, 1.205, -1.24, 0.065, 0.28)
    tin(0xb2d9e3, x, 1.39, -1.24, 0.029, 0.1)
    tin(metal, x, 1.45, -1.24, 0.03, 0.04)
    label('ТАЛКА', x, 1.2, -1.171, 0.12, 0.064, '#ecfaff', '#153469')
    const cx = 0.24 + i * 0.18
    tin(metal, cx, 1.14, -1.24, 0.083, 0.15)
    tin(0xa32d1d, cx, 1.14, -1.24, 0.084, 0.116)
    label('ТУШЁНКА', cx, 1.14, -1.155, 0.145, 0.05, '#98251c')
  }
  label('Талка   ' + bottlePrice + ' ₽', -0.45, 0.96, -0.976, 0.59, 0.14, '#ffde87', '#3c2616')
  label('Консервы   ' + canPrice + ' ₽', 0.45, 0.96, -0.976, 0.59, 0.14, '#ffde87', '#3c2616')
  // Vera, facing the aisle.
  const skin = 0xe6a078,
    hair = 0x46241d
  oval(cream, 0, 1.17, -2.02, 0.268, 0.31, 0.16)
  oval(green, 0, 1.1, -1.975, 0.245, 0.31, 0.161)
  tin(skin, 0, 1.47, -2.02, 0.073, 0.19)
  oval(hair, 0, 1.663, -2.06, 0.166, 0.206, 0.155)
  oval(hair, 0.068, 1.82, -2.12, 0.1, 0.1, 0.1)
  oval(skin, 0, 1.63, -1.998, 0.137, 0.175, 0.137)
  oval(hair, -0.046, 1.771, -1.96, 0.122, 0.057, 0.091)
  for (const side of [-1, 1]) {
    const x = side * 0.053
    oval(cream, x, 1.64, -1.872, 0.026, 0.014, 0.011)
    oval(0x362622, x, 1.64, -1.862, 0.01, 0.012, 0.006)
    oval(hair, x, 1.674, -1.873, 0.032, 0.006, 0.007)
    oval(0xfffaf0, x - 0.003, 1.644, -1.855, 0.0035, 0.0035, 0.003)
    oval(0xe4b755, side * 0.14, 1.578, -1.988, 0.009, 0.017, 0.009)
    oval(0x9f4f43, side * 0.056, 1.616, -1.87, 0.002, 0.002, 0.002)
    oval(skin, side * 0.134, 1.61, -2, 0.022, 0.038, 0.023)
    oval(cream, side * 0.238, 1.265, -2, 0.08, 0.157, 0.089)
    oval(skin, side * 0.245, 1.136, -1.955, 0.053, 0.085, 0.064)
    oval(skin, side * 0.229, 1.109, -1.8, 0.062, 0.047, 0.165)
    box(green, side * 0.151, 1.35, -1.918, 0.065, 0.176, 0.041)
  }
  oval(skin, 0, 1.601, -1.86, 0.02, 0.026, 0.022)
  part(new T.TorusGeometry(0.04, 0.006, 6, 16, 1.62).rotateZ(-2.38), 0xa22d31, 0, 1.6, -1.874)
  box(0xe7d9be, 0, 1.19, -1.81, 0.193, 0.018, 0.012)
  for (let i = 0; i < 3; i++) oval(0xd0b36e, 0, 1.25 + i * 0.045, -1.815, 0.01, 0.01, 0.006)
  label('ВЕРА', 0.096, 1.286, -1.84, 0.113, 0.048, '#fff4cc', '#27352a')
  for (const [color, geometries] of parts) {
    const geometry = mergeGeometries(geometries)
    room.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.72 })))
  }
  return room
}
