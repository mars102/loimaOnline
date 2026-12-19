import * as T from 'three'
// Программный запасной рендерер: перспективная проекция реальных 3D-моделей на Canvas.
type Face = {
  p: number[][]
  n: number[]
  double: boolean
  ground: number | null
  bias: number
  c: string
}
type ScreenPoint = [number, number]
type Projected =
  | { depth: number; ground: number | null; c: string; s: ScreenPoint[]; tree?: false }
  | {
      tree: true
      depth: number
      b: ScreenPoint
      t: ScreenPoint
      r: number
      i: number
      ground?: undefined
    }
interface World {
  scene: T.Scene
  ground: T.Mesh
  trim: T.Material
  glass: T.Material
  treePositions: number[][]
}
export class SoftwareRenderer {
  domElement: HTMLCanvasElement
  capabilities = { getMaxAnisotropy: () => 1 }
  setSize: (w: number, h: number) => void
  render: (sc: T.Scene, cam: T.PerspectiveCamera) => void
  residents?: T.Group
  invalidate: () => void
  constructor(getWorld: () => World) {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d', { alpha: false })!
    this.domElement = canvas
    this.setSize = (w, h) => {
      canvas.width = w
      canvas.height = h
    }
    let faces: Face[] | null = null,
      cachedScene: T.Scene
    this.invalidate = () => {
      faces = null
    }
    const rgb = (m: T.Material & { color?: T.Color; map?: T.Texture | null }) => {
      if (m.map?.userData?.base) return m.map.userData.base
      return '#' + (m.color?.getHexString() || '9b9985')
    }
    const shade = (c: string, k: number) => {
      if (!/^#[0-9a-f]{6}$/i.test(c)) return c
      const a = parseInt(c.slice(1), 16)
      return (
        'rgb(' +
        [a >> 16, (a >> 8) & 255, a & 255]
          .map((v) => Math.max(0, Math.min(255, Math.round(v * k))))
          .join(',') +
        ')'
      )
    }
    this.render = (sc, cam) => {
      const { scene, treePositions, ground, glass, trim } = getWorld()
      const w = canvas.width,
        h = canvas.height,
        focal = h / (2 * Math.tan((cam.fov * Math.PI) / 360))
      const horizon = h / 2 + Math.tan(cam.rotation.x) * focal
      const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon))
      sky.addColorStop(0, '#83b8e3')
      sky.addColorStop(1, '#c7e0e9')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)
      const gg = ctx.createLinearGradient(0, Math.max(0, Math.min(h, horizon)), 0, h)
      gg.addColorStop(0, sc === scene ? '#8ba16c' : '#dceafa')
      gg.addColorStop(1, sc === scene ? '#668043' : '#bcd0e5')
      ctx.fillStyle = gg
      ctx.fillRect(0, Math.max(0, horizon), w, h)
      if (sc !== cachedScene || sc !== scene) {
        faces = null
        cachedScene = sc
      }
      const collect = (root: T.Object3D, target: Face[]) => {
        root.traverseVisible((m) => {
          if (!(m instanceof T.Mesh) || Array.isArray(m.material)) return
          if (
            sc !== scene &&
            m.parent === sc &&
            m.isMesh &&
            m.geometry.type !== 'TubeGeometry' &&
            (m.position.x - cam.position.x) ** 2 + (m.position.z - cam.position.z) ** 2 > 24 ** 2
          )
            return
          if (
            !m.isMesh ||
            m instanceof T.InstancedMesh ||
            m === ground ||
            !m.geometry?.attributes.position
          )
            return
          const a = m.geometry.attributes.position,
            ind = m.geometry.index,
            indices = ind ? ind.array : Array.from({ length: a.count }, (_, i) => i),
            vs: number[][] = []
          for (let i = 0; i < a.count; i++) {
            const p = new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)
            vs.push([p.x, p.y, p.z])
          }
          const col = rgb(m.material)
          for (let i = 0; i < indices.length; i += 3) {
            const A = vs[indices[i]],
              B = vs[indices[i + 1]],
              C = vs[indices[i + 2]]
            const u = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]),
              v = new T.Vector3(C[0] - A[0], C[1] - A[1], C[2] - A[2])
            const n = u.cross(v).normalize()
            const light = 0.8 + 0.3 * Math.max(0, n.dot(new T.Vector3(-0.48, 0.78, 0.4)))
            target.push({
              p: [A, B, C],
              c: shade(col, light),
              n: [n.x, n.y, n.z],
              double: m.material.side === T.DoubleSide,
              ground: Math.max(A[1], B[1], C[1]) < 0.08 ? Math.max(A[1], B[1], C[1]) : null,
              bias: m.material === trim || m.material === glass ? 0.32 : 0,
            })
          }
        })
      }
      const residents = sc === scene ? this.residents : undefined
      if (!faces) {
        sc.updateMatrixWorld(true)
        faces = []
        const visible = residents?.visible
        if (residents) residents.visible = false
        collect(sc, faces)
        if (residents) residents.visible = !!visible
      }
      const staticCount = faces.length
      if (residents?.visible) {
        residents.updateMatrixWorld(true)
        collect(residents, faces)
      }
      const cy = Math.cos(cam.rotation.y),
        sy = Math.sin(cam.rotation.y),
        cp = Math.cos(cam.rotation.x),
        sp = Math.sin(cam.rotation.x),
        cx = cam.position.x,
        cz = cam.position.z,
        ey = cam.position.y
      function view(p: number[]) {
        const x = p[0] - cx,
          y = p[1] - ey,
          z = p[2] - cz
        const xx = cy * x - sy * z,
          zz = sy * x + cy * z
        return [xx, cp * y + sp * zz, sp * y - cp * zz]
      }
      function project(p: number[]): ScreenPoint {
        return [w / 2 + (p[0] * focal) / p[2], h / 2 - (p[1] * focal) / p[2]]
      }
      function clip(ps: number[][]) {
        const out = []
        for (let i = 0; i < ps.length; i++) {
          const a = ps[i],
            b = ps[(i + 1) % ps.length]
          const ai = a[2] > 0.14,
            bi = b[2] > 0.14
          if (ai) out.push(a)
          if (ai !== bi) {
            const t = (0.14 - a[2]) / (b[2] - a[2])
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.14])
          }
        }
        return out
      }
      for (const obj of sc.children) {
        if (!(obj instanceof T.Sprite) || !obj.material.map) continue
        const v = view([obj.position.x, obj.position.y, obj.position.z])
        if (v[2] > 8) {
          const p = project(v)
          const sw = (obj.scale.x * focal) / v[2],
            sh = (obj.scale.y * focal) / v[2]
          if (p[0] + sw > 0 && p[0] - sw < w && p[1] + sh > 0 && p[1] - sh < h)
            ctx.drawImage(obj.material.map.image, p[0] - sw / 2, p[1] - sh / 2, sw, sh)
        }
      }
      const draw: Projected[] = []
      for (const f of faces) {
        const p = f.p
        const dx = p[0][0] - cx,
          dz = p[0][2] - cz
        if (dx * dx + dz * dz > 22000) continue
        if (
          !f.double &&
          f.n[0] * (cx - p[0][0]) + f.n[1] * (ey - p[0][1]) + f.n[2] * (cz - p[0][2]) < 0
        )
          continue
        const v = p.map(view)
        if (v.every((q) => q[2] < 0.14)) continue
        const cl = clip(v)
        if (cl.length < 3) continue
        const s = cl.map(project)
        if (
          s.every((p) => p[0] < 0) ||
          s.every((p) => p[0] > w) ||
          s.every((p) => p[1] < 0) ||
          s.every((p) => p[1] > h)
        )
          continue
        draw.push({
          depth: cl.reduce((a, b) => a + b[2], 0) / cl.length - f.bias,
          ground: f.ground,
          c: f.c,
          s,
        })
      }
      faces.length = staticCount
      if (sc === scene)
        for (let i = 0; i < treePositions.length; i++) {
          const [x, z] = treePositions[i],
            height = 6 + ((i * 13) % 9) * 0.58
          const bp = view([x, 0, z]),
            tp = view([x, height, z])
          if (bp[2] < 0.5 || bp[2] > 145) continue
          const b = project(bp),
            t = project(tp),
            radius = (focal * height * 0.25) / bp[2]
          if (t[0] + radius < 0 || t[0] - radius > w) continue
          draw.push({ depth: bp[2], tree: true, b, t, r: radius, i })
        }
      draw.sort((a, b) => {
        if (a.ground != null && b.ground != null) return a.ground - b.ground
        if (a.ground != null) return -1
        if (b.ground != null) return 1
        return b.depth - a.depth
      })
      for (const d of draw) {
        if (d.tree) {
          const b = d.b,
            t = d.t,
            r = d.r
          ctx.strokeStyle = '#847a61'
          ctx.lineWidth = Math.max(1, r * 0.14)
          ctx.beginPath()
          ctx.moveTo(b[0], b[1])
          ctx.lineTo(t[0], t[1] + r * 0.48)
          ctx.stroke()
          for (let j = 0; j < 7; j++) {
            const ang = j * 2.4
            const xx = t[0] + Math.cos(ang) * r * 0.55,
              yy = t[1] + Math.sin(ang) * r * 0.67 + r * 0.45
            ctx.fillStyle = ['#486b36', '#5d803f', '#6c9149', '#789b4e'][(j + d.i) % 4]
            ctx.beginPath()
            ctx.ellipse(xx, yy, r * 0.67, r * 0.78, 0, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          ctx.fillStyle = d.c
          ctx.beginPath()
          d.s.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
          ctx.closePath()
          ctx.fill()
        }
      }
    }
  }
}
