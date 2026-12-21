import { makeSchool, schoolBirches } from './school'
import { panelHomes } from './panelHomes'
import { memorial } from './memorial'
import { graphics, profiles } from '../../core/Graphics'
import { outdoorLighting } from '../Weather'
import { tracks as createTracks } from '../Tracks'
import type { Footprint } from './types'
import { SoftwareRenderer } from '../../core/SoftwareRenderer'
import { landscape, foliage } from './landscape'
import { compact } from '../../core/InputManager'
import { crossing } from './crossing'
import { snow, snowfall } from './winter'
import { playground } from './playground'
import { makeBank } from './bank'
import { drop, elevation, meadow } from './terrain'
import { market } from './market'
import { street, roadSurface } from './street'
import { opposite } from './opposite'
import * as T from 'three'
import { makeShop } from './shop'
import { useSession } from '../../stores/session'
const $ = (id: string) => document.getElementById(id)!
function createRenderer(): T.WebGLRenderer | SoftwareRenderer {
  // A failed multisampled context can still leave WebGL 2 available on a fresh canvas.
  for (const antialias of [true, false]) {
    const canvas = document.createElement('canvas')
    canvas.addEventListener('webglcontextcreationerror', (event) => {
      console.warn('WebGL 2', (event as WebGLContextEvent).statusMessage)
    })
    try {
      const context = canvas.getContext('webgl2', {
        antialias,
        powerPreference: antialias ? 'high-performance' : 'default',
        alpha: false,
      })
      if (context) return new T.WebGLRenderer({ canvas, context, antialias })
    } catch (error) {
      console.warn('Ошибка запуска WebGL 2', { antialias, error })
    }
  }
  useSession().notice =
    'WebGL 2 недоступен. Включена упрощённая графика без текстур. Проверьте аппаратное ускорение в браузере.'
  return new SoftwareRenderer(() => ({ scene, treePositions, ground, glass, trim }))
}
const renderer = createRenderer()
if (renderer instanceof T.WebGLRenderer) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
}
$('world').append(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color('#c6d9eb')
scene.fog = new T.FogExp2('#cedeea', 0.011)
const camera = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 570)
export function resizeView() {
  const width = Math.max(1, innerWidth),
    height = Math.max(1, innerHeight)
  camera.aspect = width / height
  // Keep the horizon and weapon in frame on wide phones.
  camera.fov = compact.matches ? T.MathUtils.clamp(78 - 6 * camera.aspect, 64, 76) : 70
  camera.updateProjectionMatrix()
  if (renderer instanceof T.WebGLRenderer) {
    const profile = profiles[graphics.resolve(useSession().quality)]
    const resolution = Math.min(
      devicePixelRatio,
      profile.ratio,
      Math.sqrt(profile.pixels / (width * height)),
    )
    renderer.setDrawingBufferSize(width, height, resolution)
  } else renderer.setSize(width, height)
}
resizeView()
const sun = new T.DirectionalLight('#ffdfb9', 2.45)
sun.position.set(-84, 42, -52)
sun.castShadow = true
sun.shadow.mapSize.setScalar(compact.matches ? 1024 : 2048)
Object.assign(sun.shadow.camera, {
  left: -105,
  right: 105,
  top: 105,
  bottom: -105,
  near: 1,
  far: 300,
})
sun.shadow.normalBias = 0.035
const hemisphere = new T.HemisphereLight('#c8dcff', '#94aac7', 1.42)
scene.add(sun, hemisphere)
const lightVillage = outdoorLighting(scene, sun, hemisphere, false)
const prints =
  renderer instanceof T.WebGLRenderer
    ? createTracks(scene, (x, z) => elevation(x, z) + 0.008)
    : null
export function villageWeather(camera: T.PerspectiveCamera) {
  lightVillage(camera)
  const p = camera.position
  if (p.y < 1.78) prints?.move(0, p, 'boot')
}
let seed = 43344
function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const rr = (a: number, b: number) => a + (b - a) * rnd()
function texture(base: string, kind: string, repeat = 1) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle =
      rnd() > 0.5
        ? 'rgba(0,0,0,' + rr(0.015, 0.14) + ')'
        : 'rgba(255,255,255,' + rr(0.015, 0.12) + ')'
    ctx.fillRect(rr(0, 256), rr(0, 256), rr(1, 4), rr(1, 3))
  }
  if (kind === 'wood') {
    for (let y = 0; y < 256; y += 18) {
      ctx.fillStyle = '#241e1977'
      ctx.fillRect(0, y, 256, 2)
      ctx.fillStyle = '#ffffff25'
      ctx.fillRect(0, y + 3, 256, 1)
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = '#40322622'
        ctx.fillRect(rr(0, 230), y + rr(4, 15), rr(10, 95), 1)
      }
    }
  }
  if (kind === 'brick') {
    ctx.strokeStyle = '#e7e1d3a0'
    ctx.lineWidth = 1.7
    for (let y = 0; y < 256; y += 16) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
      for (let x = ((y / 16) % 2) * 16; x < 256; x += 32) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + 16)
        ctx.stroke()
      }
    }
  }
  if (kind === 'roof') {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#00000033'
      ctx.fillRect(x, 0, 2, 256)
      ctx.fillStyle = '#ffffff35'
      ctx.fillRect(x + 2, 0, 2, 256)
    }
  }
  if (kind === 'grass') {
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = ['#ffffff44', '#b1c6de44', '#eefaff55', '#bacee044'][Math.floor(rnd() * 4)]
      ctx.beginPath()
      ctx.ellipse(rr(0, 256), rr(0, 256), rr(2, 9), rr(1, 4), rr(0, 6), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const t = new T.CanvasTexture(c)
  t.userData.base = base
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  return t
}
const mat = (color: string, kind: string, rep = 1) =>
  new T.MeshStandardMaterial({ color: 0xffffff, map: texture(color, kind, rep), roughness: 0.88 })
const flat = (color: T.ColorRepresentation) =>
  new T.MeshStandardMaterial({ color, roughness: 0.85 })
const grass = mat('#e0ecf7', 'grass', 95),
  asphalt = mat('#8c8a83', 'road', 1),
  dirt = mat('#bbcbdc', 'dirt', 1),
  wood = mat('#795a42', 'wood', 2),
  green = mat('#729b61', 'wood', 2),
  brown = mat('#8b6955', 'wood', 2),
  white = mat('#d7d0bc', 'brick', 2),
  brick = mat('#bba48c', 'brick', 2),
  metal = mat('#9da8aa', 'roof', 2),
  grey = mat('#686a61', 'roof', 2),
  rust = mat('#a75c3c', 'roof', 2),
  trim = flat('#e5e3d3'),
  glass = new T.MeshStandardMaterial({ color: '#344c53', metalness: 0.25, roughness: 0.25 }),
  dark = flat('#483e35'),
  concrete = mat('#a9a69a', 'road'),
  poleMat = mat('#726c55', 'wood'),
  wireMat = new T.LineBasicMaterial({ color: '#333f3e' })
function mesh(geo: T.BufferGeometry, material: T.Material, parent: T.Object3D = scene) {
  const m = new T.Mesh(geo, material)
  parent.add(m)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: T.Material,
  parent: T.Object3D = scene,
) {
  const m = mesh(new T.BoxGeometry(w, h, d), material, parent)
  m.position.set(x, y, z)
  return m
}
const ground = mesh(meadow(), grass)
ground.rotation.x = -Math.PI / 2
ground.castShadow = false
ground.position.y = -0.04
// Satellite view at 1280 × 750. The 20 m scale spans about 50 pixels.
const point = ([u, v]: number[]) => [(u - 640) * 0.4, (v - 375) * 0.4]
const roadPts = [
  [188, 684],
  [345, 570],
  [465, 485],
  [540, 433],
  [590, 400],
  [659, 375],
  [747, 336],
  [796, 296],
  [825, 248],
  [847, 173],
  [867, 67],
].map(point)
export const lane = new T.CatmullRomCurve3(roadPts.map((p) => new T.Vector3(p[0], 0, p[1])))
const tracks = [
  [
    [373, 162],
    [455, 244],
    [482, 283],
    [494, 348],
    [518, 404],
    [540, 433],
    [555, 476],
    [540, 520],
    [518, 552],
    [493, 570],
    [440, 608],
    [388, 645],
    [355, 669],
  ],
  [
    [555, 476],
    [592, 499],
    [610, 571],
    [655, 607],
    [755, 639],
    [849, 695],
  ],
  [
    [555, 476],
    [567, 536],
    [605, 585],
    [650, 603],
    [608, 689],
  ],
  [
    [494, 348],
    [544, 320],
    [589, 292],
  ],
  [
    [847, 194],
    [896, 213],
    [919, 269],
    [913, 355],
    [949, 437],
    [880, 484],
  ],
  [
    [913, 355],
    [862, 406],
    [880, 484],
  ],
].map((path) => path.map(point))
function strip(
  curve: T.CatmullRomCurve3,
  width: number,
  material: T.Material,
  y: number,
  lateral = 0,
) {
  const segments = curve === lane ? 160 : Math.max(160, Math.ceil(curve.getLength() / 0.65))
  const pts = curve.getPoints(segments),
    verts: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const steps = curve === lane ? 1 : Math.ceil(width * 5)
  let len = 0
  pts.forEach((p, i) => {
    const d = pts[Math.min(i + 1, segments)]
      .clone()
      .sub(pts[Math.max(0, i - 1)])
      .normalize()
    if (i) len += p.distanceTo(pts[i - 1])
    for (let k = 0; k <= steps; k++) {
      const offset = lateral + width * (0.5 - k / steps),
        x = p.x - d.z * offset,
        z = p.z + d.x * offset
      const height = curve === lane ? 0 : elevation(x, z)
      // Keep the curved descent above the triangles of the snow mesh.
      const clearance =
        curve === lane
          ? 0
          : 0.014 * T.MathUtils.smoothstep(z, 37, 44) * (1 - T.MathUtils.smoothstep(x, -30, -20))
      verts.push(x, y + height + clearance, z)
      uv.push((width * k) / steps / 6, len / 6)
      if (i && k) {
        const j = i * (steps + 1) + k,
          a = j - steps - 2
        idx.push(a, j - 1, a + 1, a + 1, j - 1, j)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const m = mesh(geo, material)
  m.material.side = T.DoubleSide
  m.castShadow = false
}
asphalt.map = roadSurface()
strip(lane, 11, dirt, 0.004)
strip(lane, 6.6, asphalt, 0.012)
strip(lane, 0.085, flat('#c4bfab'), 0.019)
tracks.forEach((p, i) =>
  strip(
    new T.CatmullRomCurve3(p.map((v) => new T.Vector3(v[0], 0, v[1]))),
    i < 2 ? 4.7 : 3.1,
    dirt,
    0.005 + i * 0.0003,
  ),
)
function patch(x: number, z: number, w: number, d: number, rotation: number, material: T.Material) {
  const p = mesh(new T.PlaneGeometry(w, d), material)
  p.rotation.set(-Math.PI / 2, 0, rotation)
  p.position.set(x, 0.008, z)
  p.castShadow = false
  return p
}

patch(-58, -35, 7, 23, 0.32, dirt)

const buildings: Footprint[] = [],
  obstacles: Footprint[] = []
function roof(
  w: number,
  d: number,
  h: number,
  r: number,
  parent: T.Object3D,
  material: T.Material,
  hip = true,
) {
  const a = w / 2 + 0.38,
    b = d / 2 + 0.38,
    k = hip ? Math.max(0, a - b * 0.76) : a
  const v = [-a, h, -b, a, h, -b, a, h, b, -a, h, b, -k, h + r, 0, k, h + r, 0],
    idx = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0]
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0.5, 1, 0.5], 2))
  geo.setIndex(idx.reverse())
  geo.computeVertexNormals()
  mesh(geo, snow, parent).position.y = 0.095
  const m = mesh(geo, material, parent)
  m.material.side = T.DoubleSide
  return m
}
function windowAt(x: number, y: number, z: number, w: number, h: number, g: T.Group, side = 1) {
  box(w + 0.19, h + 0.18, 0.12, x, y, z, trim, g)
  box(w, h, 0.14, x, y, z + side * 0.06, glass, g)
  box(0.055, h, 0.18, x, y, z + side * 0.1, trim, g)
  box(w, 0.06, 0.18, x, y + h * 0.15, z + side * 0.1, trim, g)
  box(w + 0.3, 0.09, 0.28, x, y - h / 2 - 0.11, z, trim, g)
}
function sign(
  label: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  g: T.Group,
  bg = '#e9e4ca',
  fg = '#294b30',
) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 192
  const ctx = c.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 192)
  ctx.strokeStyle = fg
  ctx.lineWidth = 8
  ctx.strokeRect(10, 10, 748, 172)
  ctx.fillStyle = fg
  ctx.font = 'bold 80px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 384, 100, 710)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  const m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }), g)
  m.position.set(x, y, z)
}
function house(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle: number,
  wall: T.Material,
  top: T.Material,
  opts: {
    hip?: boolean
    rise?: number
    floors?: number
    door?: boolean
    shop?: boolean
    label?: string
    chimney?: boolean
    gable?: boolean
  } = {},
) {
  const g = new T.Group()
  scene.add(g)
  g.position.set(x, 0, z)
  g.rotation.y = angle
  box(w + 0.18, 0.38, d + 0.18, 0, 0.19, 0, concrete, g)
  box(w, h, d, 0, 0.38 + h / 2, 0, wall, g)
  roof(w, d, h + 0.38, opts.rise || Math.min(d * 0.34, 3), g, top, opts.hip !== false)
  const floor = opts.floors || 1
  for (let f = 0; f < floor; f++) {
    const y = 1.55 + f * 2.35
    for (let i = 0; i < Math.floor(w / 2.5); i++) {
      const xx = -w / 2 + 1.35 + (i * (w - 2.7)) / Math.max(1, Math.floor(w / 2.5) - 1)
      if (f === 0 && Math.abs(xx) < 0.85 && opts.door !== false) continue
      windowAt(xx, y, d / 2 + 0.035, 1.05, 1.25, g)
      windowAt(xx, y, -d / 2 - 0.035, 1.05, 1.25, g, -1)
    }
  }
  if (opts.door !== false) {
    box(1.22, 2.1, 0.14, 0, 1.35, d / 2 + 0.08, dark, g)
    box(1.0, 1.92, 0.17, 0, 1.33, d / 2 + 0.12, opts.shop ? green : brown, g)
    box(0.08, 0.08, 0.23, 0.35, 1.17, d / 2 + 0.18, trim, g)
    box(2, 0.22, 1.05, 0, 0.11, d / 2 + 0.52, concrete, g)
    box(1.65, 0.18, 0.65, 0, 0.31, d / 2 + 0.32, concrete, g)
  }
  if (opts.chimney) {
    box(0.52, 1.3, 0.52, w * 0.23, h + 1.75, 0, brick, g)
  }

  buildings.push({ x, z, w, d, angle, shop: opts.shop, label: opts.label })
  obstacles.push({ x, z, w: w + 0.6, d: d + 0.6, angle })
  return g
}
// Геометрия приблизительно снята с просмотренной спутниковой карты, ось X — восток, Z — юг.
const shop = makeShop({ scene, box, mesh, flat, mat, sign, buildings, obstacles })
shop.position.y = -drop
export const monument = memorial(shop, { obstacles, sign })
// Follow the blue annex, then turn behind the shop into the original yard lane.
const sideRoad = new T.CatmullRomCurve3([
  ...[
    [-11.4, 10.1],
    [-10.7, 7],
    [-10.15, 3],
    [-10.25, -2],
    [-9, -5.7],
    [-5.8, -7.2],
    [0, -8],
  ].map(([x, z]) => shop.localToWorld(new T.Vector3(x, 0, z)).setY(0)),
  new T.Vector3(4, 0, 26.4),
])
tracks.push(sideRoad.getPoints(32).map((p) => [p.x, p.z]))
const packedSnow = dirt.clone()
packedSnow.color.setHex(0xd8d3cd)
strip(sideRoad, 3.35, packedSnow, 0.011)
const rut = dirt.clone()
rut.color.setHex(0xb1aba3)
for (const side of [-1, 1]) strip(sideRoad, 0.31, rut, 0.018, side * 0.77)
const parkingGeo = new T.PlaneGeometry(17.6, 4.5, 2, 48)
parkingGeo.rotateX(-Math.PI / 2)
parkingGeo.translate(0, 0, 7.25)
const parkingPos = parkingGeo.attributes.position
for (let i = 0; i < parkingPos.count; i++) {
  const p = shop.localToWorld(new T.Vector3().fromBufferAttribute(parkingPos, i))
  parkingPos.setY(i, drop + elevation(p.x, p.z) + 0.009)
}
parkingGeo.computeVertexNormals()
const shoulder = dirt.clone()
shoulder.map = dirt.map!.clone()
shoulder.map.repeat.set(5, 1.4)
shoulder.map.anisotropy = 4
const parking = mesh(parkingGeo, shoulder, shop)
parking.castShadow = false
const shopPole = shop.localToWorld(new T.Vector3(3.47, 0, 5.6))
const hall = opposite({ scene, box, mesh, mat, flat, buildings, obstacles, dirt, concrete })
const apron = hall.localToWorld(new T.Vector3(-8, 0, 22.4))
const gravel = dirt.clone()
gravel.map = dirt.map!.clone()
gravel.map.repeat.set(8, 3)
patch(apron.x, apron.z, 37, 11.6, 0.54, gravel).position.y = 0.01
const bank = makeBank({ scene, mesh, box, flat, mat, sign, buildings, obstacles, concrete })
playground({ bank, obstacles, box, dirt })
const forecourt = bank.localToWorld(new T.Vector3(0, 0, 19))
patch(forecourt.x, forecourt.z, 24, 7, 0.52, gravel).position.y = 0.008
export const school = makeSchool({ scene, buildings, obstacles, sign })
const cottage = house(-15.6, 26, 10, 10, 5.55, 0.43, mat('#987052', 'wood', 2), grey, {
  rise: 2.35,
  floors: 2,
  door: false,
  label: 'Деревянный дом',
})
cottage.position.y = elevation(cottage.position.x, cottage.position.z)
const west = new T.Group()
cottage.add(west)
west.rotation.y = -Math.PI / 2
for (const [x, y] of [
  [-3.85, 1.42],
  [-0.65, 1.42],
  [-2.15, 4.14],
  [0.04, 4.14],
])
  windowAt(x, y, 5.03, 0.86, 1.36, west)
const east = new T.Group()
cottage.add(east)
east.rotation.y = Math.PI / 2
for (const x of [-3.6, -1.2, 1.2, 3.6])
  for (const y of [1.5, 4.13]) windowAt(x, y, 5.03, 1, 1.4, east)
const siding = mat('#806348', 'wood', 2)
box(0.18, 5.53, 3.35, -5.03, 3.12, 3.33, siding, cottage)
box(1.76, 2.4, 3.36, -5.91, 1.18, 3.29, siding, cottage)
box(2.31, 0.11, 3.76, -5.97, 2.49, 3.28, rust, cottage).rotation.z = 0.22
box(0.1, 2.06, 1.31, -6.84, 1.03, 3.2, wood, cottage)
for (const y of [0.5, 1.59]) box(0.13, 0.08, 1.31, -6.91, y, 3.2, grey, cottage)
const annex = cottage.localToWorld(new T.Vector3(-5.91, 0, 3.29))
obstacles.push({ x: annex.x, z: annex.z, w: 1.9, d: 3.4, angle: 0.43 })
const driveway = new T.CatmullRomCurve3(
  [
    [-28, 19],
    [-27, 23],
    [-25, 27],
    [-24, 30],
    [-26, 34],
    [-30, 38],
    [-36, 43],
    [-42, 47],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
)
strip(driveway, 2.5, dirt, 0.007)
const tracksides = driveway.getPoints(90)
const vergeVertices = [],
  vergeColors = []
let vergeSeed = 131
const sample = () => (vergeSeed = (vergeSeed * 16807) % 2147483647) / 2147483647
for (let i = 0; i < 23000; i++) {
  const x = -39 + sample() * 19,
    z = 22 + sample() * 21
  if (
    z < 22.5 - (x + 29) * 0.65 ||
    x < -36 + 0.18 * (z - 30) ||
    solid(x, z, 0.1) ||
    tracksides.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 1.6)
  )
    continue
  const y = elevation(x, z) - 0.045,
    h = 0.11 + 0.32 * sample() ** 3,
    w = 0.009 + sample() * 0.016
  vergeVertices.push(x - w, y, z, x + w, y, z + 0.03, x + sample() * 0.22 - 0.11, y + h, z + 0.1)
  const t = sample()
  vergeColors.push(
    0.044,
    0.075,
    0.013,
    0.075,
    0.1,
    0.02,
    0.15 + 0.32 * t,
    0.27 + 0.25 * t,
    0.04 + 0.06 * t,
  )
}
const vergeGeo = new T.BufferGeometry()
vergeGeo.setAttribute('position', new T.Float32BufferAttribute(vergeVertices, 3))
vergeGeo.setAttribute('color', new T.Float32BufferAttribute(vergeColors, 3))
mesh(vergeGeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })).castShadow =
  false
export const bazaar = market({ scene, sign, mesh, box, flat, mat, obstacles })
street({ scene, mesh, box, mat, flat, buildings, obstacles })
house(20, -39, 13, 8, 3.15, -0.12, wood, rust, { hip: false, chimney: true })
house(20, -51, 10, 9, 3, 0.18, wood, grey, {})
house(68, -99, 12, 8, 3, -0.18, wood, metal, {})
house(97, -83, 18, 8, 3, -0.24, white, grey, {})
house(-45, -74, 19, 12, 3, 0.53, white, metal, {})
panelHomes({ scene, buildings, obstacles })
house(-55, 43, 7, 5, 2.55, 0.6, wood, grey, { hip: false })
house(-72, 110, 14, 7, 3, 0.55, white, metal, {}).position.y = elevation(-72, 110)
house(105, 26, 27, 13, 5.1, 0.52, white, grey, { floors: 2 })
house(88, 115, 21, 12, 3, 1.14, brown, grey, {})
house(-121, 25, 42, 14, 4, 0.69, white, metal, {})
for (const [x, z] of [
  [-13, 70],
  [12, 87],
  [31, 83],
  [40, 80],
])
  house(x, z, 5, 3, 2.3, 0.7, wood, metal, { door: false })
// Oval playing field west of the bank.
const field = new T.CatmullRomCurve3(
  Array.from({ length: 48 }, (_, i) => {
    const t = (i * Math.PI) / 24,
      u = 14 * Math.cos(t),
      v = 32 * Math.sin(t)
    return new T.Vector3(-95 + 0.86 * u + 0.51 * v, 0, -29 - 0.51 * u + 0.86 * v)
  }),
  true,
)
strip(field, 1.8, dirt, 0.003)
for (const end of [-1, 1]) {
  const goal = new T.Group()
  scene.add(goal)
  goal.rotation.y = 0.535
  goal.position.set(-95 + end * 13, 0, -29 + end * 22)
  for (const x of [-3, 3]) box(0.1, 2.3, 0.1, x, 1.15, 0, trim, goal)
  box(6.1, 0.1, 0.1, 0, 2.3, 0, trim, goal)
}

function post(x: number, z: number, h: number) {
  const m = mesh(new T.CylinderGeometry(0.105, 0.18, h - elevation(x, z), 10), poleMat)
  m.position.set(x, (h + elevation(x, z)) / 2, z)
  box(1.65, 0.13, 0.14, x, h - 0.35, z, poleMat)
  return [x, z, h]
}
const poles = [
  [-93, 65, 8],
  [-54, 44, 8.5],
  [-21.5, 20.2, 8.2],
  [-13.2, 17.1, 7.6],
  [shopPole.x, shopPole.z, 8],
  [30, -3, 8.2],
  [66, -28, 8],
  [83, -54, 8],
]
post(-13.95, 15.65, 7.6)
box(3.2, 0.11, 0.14, -13.57, 7.24, 16.37, poleMat).rotation.y = -1.12
poles.forEach((p) => post(p[0], p[1], p[2]))
for (let i = 1; i < poles.length; i++) {
  const [x, z, h] = poles[i - 1],
    [X, Z, H] = poles[i]
  for (const off of [-0.7, 0, 0.7]) {
    const pts = []
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      pts.push(
        new T.Vector3(
          x + (X - x) * t + off,
          h + (H - h) * t - 0.35 - Math.sin(t * Math.PI) * 0.65,
          z + (Z - z) * t,
        ),
      )
    }
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wireMat))
  }
}
function fence(x: number, z: number, len: number, angle: number) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  g.rotation.y = angle
  scene.add(g)
  const mat = flat('#374b3c')
  for (let i = 0; i <= len; i += 2) {
    box(0.08, 1.0, 0.08, i - len / 2, 0.5, 0, mat, g)
    if (i < len) {
      const m = box(2.12, 0.045, 0.045, i - len / 2 + 1, 0.53, 0, mat, g)
      m.rotation.z = 0.4
      const n = box(2.12, 0.045, 0.045, i - len / 2 + 1, 0.53, 0, mat, g)
      n.rotation.z = -0.4
    }
  }
  box(len, 0.05, 0.05, 0, 0.94, 0, mat, g)
}
fence(51, 4, 16, 0.47)
fence(43, -9, 16, 0.47)
for (let i = 0; i < 5; i++) {
  const bed = patch(46 + i * 2.15, -1 - i * 1.1, 1.55, 11, 0.47, wood)
  bed.position.y = 0.016
}
crossing({ scene, mesh, box, flat, patch, metal, bank })
function car(
  x: number,
  z: number,
  w: number,
  d: number,
  color: string,
  angle: number,
  van = false,
) {
  const g = new T.Group()
  scene.add(g)
  g.position.set(x, 0, z)
  g.rotation.y = angle
  const m = flat(color),
    rubber = flat('#252822')
  box(w, 0.67, d, 0, 0.67, 0, m, g)
  box(w * 0.94, van ? 1.18 : 0.62, d * 0.66, 0, van ? 1.48 : 1.28, -0.15, m, g)
  box(w * 0.84, van ? 0.59 : 0.42, 0.05, 0, van ? 1.65 : 1.4, d * 0.33, glass, g)
  box(w * 0.84, 0.44, 0.05, 0, 1.4, -d * 0.33, glass, g)
  for (const side of [-1, 1]) {
    box(0.04, 0.44, d * 0.46, side * w * 0.48, van ? 1.65 : 1.4, -0.17, glass, g)
    for (const dz of [-d * 0.32, d * 0.32]) {
      const wheel = mesh(new T.CylinderGeometry(0.34, 0.34, 0.23, 16), rubber, g)
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(side * w * 0.48, 0.35, dz)
    }
  }
  for (const x of [-w * 0.32, w * 0.32]) box(0.32, 0.23, 0.06, x, 0.75, d / 2, trim, g)
  obstacles.push({ x, z, w, d, angle })
}
car(-56, -32, 1.9, 4.6, '#a5453e', 0.32)
car(-54, -26, 2, 4.6, '#c7c7bc', 0.32, true)

// Деревья: стволы берёз, кроны из независимых групп листвы.
// Small overlapping leaf clusters break up the silhouette of the instanced crowns.
const treePositions: number[][] = []
const treeTrunk = new T.CylinderGeometry(0.085, 0.18, 1, 8)
const { geo: leavesGeo, material: leafMat } = foliage()
const trunks = new T.InstancedMesh(treeTrunk, mat('#c5c6b7', 'wood'), 240),
  leaves = new T.InstancedMesh(leavesGeo, leafMat, 1900)
trunks.castShadow = trunks.receiveShadow = leaves.castShadow = leaves.receiveShadow = true
scene.add(trunks, leaves)
let ti = 0,
  li = 0
const dummy = new T.Object3D()
const distToRoad = (x: number, z: number) =>
  Math.min(
    ...roadPts.map((p, i) => {
      if (i === roadPts.length - 1) return Math.hypot(x - p[0], z - p[1])
      const q = roadPts[i + 1],
        dx = q[0] - p[0],
        dz = q[1] - p[1],
        t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t)
    }),
  )
function solid(x: number, z: number, margin = 0) {
  return obstacles.some((b) => {
    const dx = x - b.x,
      dz = z - b.z,
      c = Math.cos(b.angle),
      s = Math.sin(b.angle)
    return (
      Math.abs(c * dx - s * dz) < b.w / 2 + margin && Math.abs(s * dx + c * dz) < b.d / 2 + margin
    )
  })
}
function tree(x: number, z: number, h = rr(5, 11)) {
  if (ti >= 240 || li + 8 >= 1900) return
  treePositions.push([x, z])
  dummy.position.set(x, h * 0.32 + elevation(x, z), z)
  dummy.scale.set(h * 0.12, h * 0.64, h * 0.12)
  dummy.rotation.set(0, rr(0, 6.28), 0)
  dummy.updateMatrix()
  trunks.setMatrixAt(ti++, dummy.matrix)
  for (let j = 0; j < 7; j++) {
    const a = rr(0, 6.28),
      rad = j === 0 ? 0 : (rr(0.35, 1.6) * h) / 8
    dummy.position.set(
      x + Math.cos(a) * rad,
      h * rr(0.68, 0.91) + elevation(x, z),
      z + Math.sin(a) * rad,
    )
    dummy.scale.set(h * rr(0.12, 0.21), h * rr(0.18, 0.31), h * rr(0.12, 0.2))
    dummy.rotation.set(rr(-0.3, 0.3), a, rr(-0.3, 0.3))
    dummy.updateMatrix()
    leaves.setMatrixAt(li, dummy.matrix)
    leaves.setColorAt(li++, new T.Color().setHSL(rr(0.55, 0.61), rr(0.08, 0.2), rr(0.66, 0.93)))
  }
}
for (const p of [
  [-10, 37],
  [-4, 29],
  [12, 35],
  [23, 20],
  [26, 15],
  [29, 24],
  [32, 19],
  [38, 14],
  [45, 12],
  [53, 15],
  [65, 2],
  [68, -7],
  [69, -18],
  [29, -28],
  [34, -39],
  [-54, -5],
  [-59, 26],
  [-47, 46],
])
  tree(p[0], p[1], rr(7, 12))
const nearTrack = (x: number, z: number) =>
  tracks.some((path) =>
    path.slice(1).some(([u, v], i) => {
      const [a, b] = path[i],
        dx = u - a,
        dz = v - b,
        t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(x - a - t * dx, z - b - t * dz) < 3.6
    }),
  )
const openGround = (x: number, z: number) =>
  (x > -42 && x < -19 && z > 18 && z < 44) ||
  nearTrack(x, z) ||
  (x < -66 && z < 4 && z > -65) ||
  (x > -54 && x < 22 && z > -33 && z < 29) ||
  (x > 38 && x < 60 && z > -10 && z < 6)
for (let i = 0; i < 550 && ti < 225; i++) {
  const x = rr(-164, 164),
    z = rr(-164, 164)
  if (
    solid(x, z, 3) ||
    distToRoad(x, z) < 9 ||
    treePositions.some((p) => Math.hypot(x - p[0], z - p[1]) < 3.6) ||
    openGround(x, z)
  )
    continue
  tree(x, z)
}
for (const [x, z, h] of [
  [-13.25, 4.7, 9],
  [-12.56, 1.3, 6.7],
  [-13.43, -1.7, 10],
  [-12.77, -4.8, 8.4],
  [-14, -7, 7.2],
  [-8, -10, 8.5],
]) {
  const p = shop.localToWorld(new T.Vector3(x, 0, z))
  tree(p.x, p.z, h)
}
for (const x of schoolBirches) {
  const p = school.localToWorld(new T.Vector3(x, 0, -11))
  tree(p.x, p.z, 10 + Math.sin(x))
}
trunks.count = ti
leaves.count = li
trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true
const bush = new T.InstancedMesh(leavesGeo, leafMat, 420)
scene.add(bush)
bush.castShadow = true
const schoolLocal = new T.Vector3()
let bi = 0
for (let i = 0; i < 850 && bi < 420; i++) {
  const x = rr(-100, 100),
    z = rr(-100, 100)
  if (openGround(x, z) || solid(x, z, 1) || distToRoad(x, z) < 7.5) continue
  school.worldToLocal(schoolLocal.set(x, 0, z))
  if (Math.abs(schoolLocal.x) < 17 && schoolLocal.z > -13 && schoolLocal.z < 15) continue
  dummy.position.set(x, 0.45 + elevation(x, z), z)
  dummy.scale.set(rr(0.3, 1.25), rr(0.35, 0.95), rr(0.4, 1.2))
  dummy.rotation.set(0, rr(0, 6), 0)
  dummy.updateMatrix()
  bush.setMatrixAt(bi, dummy.matrix)
  bush.setColorAt(bi++, new T.Color().setHSL(rr(0.55, 0.6), 0.14, rr(0.63, 0.9)))
}
bush.count = bi
if (renderer instanceof T.WebGLRenderer) landscape(scene, grass, sun)
export const updateSnow =
  renderer instanceof T.WebGLRenderer ? snowfall(scene, compact.matches) : undefined
function valid(x: number, z: number) {
  return (
    ((Math.abs(x) < 99.6 && Math.abs(z) < 99.6) || (x > -128 && x < -25 && z > -68 && z < 140)) &&
    !solid(x, z, 0.4) &&
    !treePositions.some((p) => Math.hypot(x - p[0], z - p[1]) < 0.43)
  )
}
const stopCenter = hall.localToWorld(new T.Vector3(-10.1, 0, 17.45))
// Ploughed snow along both verges. Leave gaps across paths and the stop approach.
if (renderer instanceof T.WebGLRenderer) {
  const banks = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshStandardMaterial({ color: 0xd9e6f5, roughness: 1 }),
    480,
  )
  const mound = new T.Object3D()
  let count = 0
  const c = Math.cos(hall.rotation.y),
    s = Math.sin(hall.rotation.y)
  const points = lane.getSpacedPoints(240)
  for (let i = 1; i < points.length - 1; i++) {
    const tangent = points[i + 1]
      .clone()
      .sub(points[i - 1])
      .normalize()
    for (const side of [-1, 1]) {
      const offset = side * (4.75 + 0.17 * Math.sin(i * 1.72))
      const x = points[i].x - tangent.z * offset,
        z = points[i].z + tangent.x * offset
      const gap = Math.abs((x - stopCenter.x) * c - (z - stopCenter.z) * s)
      if (gap < 2.1 || tracks.some((path) => path.some(([u, v]) => Math.hypot(u - x, v - z) < 5)))
        continue
      const height = 0.18 + 0.11 * Math.cos(i * 0.63 + side) + 0.085 * Math.sin(i * 2.7) ** 2
      mound.position.set(x, -0.06, z)
      mound.scale.set(0.73 + 0.15 * Math.sin(i), height, 1.8)
      mound.rotation.y = Math.atan2(tangent.x, tangent.z)
      mound.updateMatrix()
      banks.setMatrixAt(count++, mound.matrix)
    }
  }
  banks.count = count
  banks.receiveShadow = banks.castShadow = true
  scene.add(banks)
}
const X = (x: number) => (x + 133) * 1.05,
  Z = (z: number) => (z + 103) * 1.05
const mc = ($('map') as HTMLCanvasElement).getContext('2d')!
function drawMap(yaw: number) {
  mc.clearRect(0, 0, 260, 260)
  mc.fillStyle = '#779368'
  mc.fillRect(0, 0, 260, 260)
  mc.strokeStyle = '#ffffff15'
  mc.lineWidth = 0.6
  for (let i = 0; i < 260; i += 26) {
    mc.beginPath()
    mc.moveTo(i, 0)
    mc.lineTo(i, 260)
    mc.moveTo(0, i)
    mc.lineTo(260, i)
    mc.stroke()
  }
  function path(pts: number[][], w: number, c: string) {
    mc.strokeStyle = c
    mc.lineWidth = w
    mc.lineCap = 'round'
    mc.lineJoin = 'round'
    mc.beginPath()
    pts.forEach((p, i) => (i ? mc.lineTo(X(p[0]), Z(p[1])) : mc.moveTo(X(p[0]), Z(p[1]))))
    mc.stroke()
  }
  tracks.forEach((p) => path(p, 6, '#ad9b7d'))
  path(roadPts, 16, '#b5a689')
  path(roadPts, 9, '#767a77')
  for (const p of treePositions) {
    mc.fillStyle = '#4163449c'
    mc.beginPath()
    mc.arc(X(p[0]), Z(p[1]), 3.3, 0, Math.PI * 2)
    mc.fill()
  }
  for (const b of buildings) {
    mc.save()
    mc.translate(X(b.x), Z(b.z))
    mc.rotate(-b.angle)
    mc.fillStyle = b.shop ? '#d9b670' : '#d7d4c3'
    mc.fillRect(-b.w * 0.525, -b.d * 0.525, b.w * 1.05, b.d * 1.05)
    mc.strokeStyle = '#344a3c'
    mc.lineWidth = 1
    mc.strokeRect(-b.w * 0.525, -b.d * 0.525, b.w * 1.05, b.d * 1.05)
    mc.restore()
  }
  mc.fillStyle = '#182e23'
  mc.font = 'bold 11px Arial'
  const memorialPoint = monument.getWorldPosition(new T.Vector3())
  mc.fillText('Мемориал', X(memorialPoint.x), Z(memorialPoint.z) - 11)
  mc.fillText('Магазин', X(shop.position.x) + 10, Z(shop.position.z) + 9)
  mc.fillText('Остановка', X(stopCenter.x) - 18, Z(stopCenter.z) - 6)
  mc.fillText('Школа', X(school.position.x) - 15, Z(school.position.z) + 3)
  mc.fillText('СберБанк', X(-65), Z(-11))
  mc.fillStyle = '#e2f1e2'
  mc.font = '10px Arial'
  mc.fillText('ул. На Лальск', X(-90), Z(64))
  mc.save()
  mc.translate(X(camera.position.x), Z(camera.position.z))
  mc.rotate(-yaw)
  mc.fillStyle = '#efffb8'
  mc.strokeStyle = '#1f3925'
  mc.lineWidth = 2
  mc.beginPath()
  mc.moveTo(0, -11)
  mc.lineTo(6, 7)
  mc.lineTo(0, 4)
  mc.lineTo(-6, 7)
  mc.closePath()
  mc.fill()
  mc.stroke()
  mc.restore()
  mc.fillStyle = '#17291f'
  mc.fillRect(9, 240, 26, 2)
  mc.font = '10px Arial'
  mc.fillText('20 м', 9, 236)
  mc.strokeStyle = '#ffffffa0'
  mc.strokeRect(0.5, 0.5, 259, 259)
}

export {
  renderer,
  scene,
  camera,
  shop,
  bank,
  hall,
  valid,
  drawMap,
  distToRoad,
  stopCenter,
  SoftwareRenderer,
}
