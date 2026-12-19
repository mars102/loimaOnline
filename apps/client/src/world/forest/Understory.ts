import { shore } from './Lake'
import * as T from 'three'
import { forestStartZ, trail } from '@loima/shared'
import { climate } from '../Weather'
import { clearing } from '../cabin/cabin'
import { denDistance } from './Den'
import type { Ground } from './Impacts'
import type { ForestTree } from './winter'

export function birchBark() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e4e0d6'
  ctx.fillRect(0, 0, 128, 1024)
  const rand = (v: number) => Math.abs(Math.sin(v * 231.72) * 17491) % 1
  let seed = 327
  for (let i = 0; i < 1800; i++) {
    const y = rand(++seed) * 1024
    ctx.fillStyle = i < 1500 ? '#81786824' : y > 850 ? '#262429' : '#383638'
    ctx.fillRect(
      rand(++seed) * 128,
      y,
      2 + rand(++seed) * 25,
      1 + rand(++seed) * (y > 850 ? 12 : 3),
    )
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map })
}

// Bake scattered details into small static patches, one draw per visible patch.
export function understory(scene: T.Scene, ground: Ground, trees: ForestTree[]) {
  let seed = 76351
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const patches = new Map<
    number,
    { x: number; z: number; positions: number[]; colors: number[]; indices: number[] }
  >()
  const color = new T.Color()
  const up = new T.Vector3(0, 1, 0),
    offset = new T.Vector3()
  const q = new T.Quaternion(),
    axis = new T.Vector3()
  const snow = 0xe5f1ff
  for (let i = 0; i < 2100; i++) {
    const z = random() * (forestStartZ + 112) - 94
    const side = random() < 0.5 ? 1 : -1
    const x = trail(z) + side * (2.15 + random() ** 2 * 26)
    if (shore(x, z) || clearing(x, z) || denDistance(x, z) < 5) continue
    const y = ground(x, z)
    const tx = Math.floor(x / 20),
      tz = Math.floor(z / 20),
      key = tx * 1000 + tz
    if (!patches.has(key))
      patches.set(key, { x: tx * 20 + 10, z: tz * 20 + 10, positions: [], colors: [], indices: [] })
    const { positions, colors, indices } = patches.get(key)!
    function stem(
      a: number,
      b: number,
      c: number,
      dx: number,
      dy: number,
      dz: number,
      r: number,
      end: number,
      tint: number,
      n = 3,
    ) {
      const start = positions.length / 3
      q.setFromUnitVectors(up, axis.set(dx, dy, dz).normalize())
      color.setHex(tint)
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < n; j++) {
          const angle = (j * 2 * Math.PI) / n
          offset
            .set(Math.cos(angle), 0, Math.sin(angle))
            .multiplyScalar(row ? end : r)
            .applyQuaternion(q)
          positions.push(
            x + a + offset.x + dx * row,
            y + b + offset.y + dy * row,
            z + c + offset.z + dz * row,
          )
          colors.push(color.r, color.g, color.b)
          if (row) {
            const k = start + j,
              l = start + ((j + 1) % n)
            indices.push(k, k + n, l, l, k + n, l + n)
            if (j > 0 && j < n - 1) indices.push(start + n, k + n + 1, k + n)
          }
        }
    }
    const kind = random()
    if (kind < 0.095 && Math.abs(x - trail(z)) > 4.5) {
      if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 0.55)) continue
      if (kind < 0.04) {
        const dx = side * (1.4 + random()),
          dz = random() * 2 - 1,
          dy = ground(x + dx, z + dz) - y
        stem(0, 0.085, 0, dx, dy, dz, 0.165, 0.112, 0x594034, 7)
        stem(0, 0.21, 0, dx, dy, dz, 0.14, 0.118, snow, 7)
        stem(dx * 0.6, 0.2 + dy * 0.6, dz * 0.6, -0.1, 0.29, 0.12, 0.045, 0.02, 0x44332a)
      } else {
        const h = 0.2 + random() * 0.35
        stem(0, -0.12, 0, 0, h + 0.12, 0, 0.29, 0.19, 0x50382d, 8)
        stem(0, h - 0.032, 0, 0, 0.104, 0, 0.23, 0.18, snow, 8)
      }
    } else if (kind < 0.31) {
      for (let j = 0; j < 6; j++) {
        const dx = random() - 0.5,
          dz = random() - 0.5,
          h = 0.35 + random() * 0.69
        stem(0, -0.08, 0, dx, h, dz, 0.019, 0.004, 0x563e31)
        stem(dx * 0.55, h * 0.55 - 0.08, dz * 0.55, dx * 0.14, 0.25, -0.17, 0.012, 0.002, 0x796351)
      }
    } else {
      for (let j = 0; j < 8; j++) {
        const a = random() - 0.5,
          b = random() - 0.5,
          h = 0.13 + random() * 0.32
        stem(
          a * 0.39,
          -0.06,
          b * 0.39,
          a * 0.4,
          h,
          b * 0.4,
          0.011,
          0.001,
          j % 2 ? 0xa28555 : 0xd9b981,
        )
      }
    }
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  const tiles = Array.from(patches.values(), ({ positions, colors, indices, x, z }) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    mesh.name = 'Подлесок'
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
    return { mesh, x, z }
  })
  return (p: T.Vector3) => {
    const reach = Math.min(48, climate.reach * 0.76)
    for (const tile of tiles)
      tile.mesh.visible =
        Math.max(0, Math.abs(tile.x - p.x) - 10) ** 2 +
          Math.max(0, Math.abs(tile.z - p.z) - 10) ** 2 <
        reach ** 2
  }
}
