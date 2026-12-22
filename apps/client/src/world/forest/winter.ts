import { shore, lakeDistance } from './Lake'
import { birchBark, understory } from './Understory'
import { climate } from '../Weather'
import { snowflake } from '../snowflake'
import { forestStartZ } from '@loima/shared'
import { snowSurface } from './Impacts'
import { clearing } from '../cabin/cabin'
import * as T from 'three'

// Draw each branch once, then reuse the canopy on intersecting planes.
export interface ForestTree {
  x: number
  z: number
  size: number
}
function canopy(random: () => number, kind: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d')!
  c.lineCap = 'round'
  function line(x: number, y: number, u: number, v: number, width: number, color: string) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function twig(x: number, y: number, dx: number, dy: number, w: number, depth: number) {
    const u = x + dx,
      v = y + dy
    line(x, y, u, v, w, '#252d36')
    line(x, y - w * 0.5, u, v - w * 0.5, w * 0.55, '#acbccd')
    if (!depth) return
    for (let i = 0; i < 4; i++) {
      const t = 0.32 + i * 0.21
      twig(
        x + dx * t,
        y + dy * t,
        dx * (0.25 + random() * 0.32),
        dy * 0.35 + (random() - 0.58) * Math.abs(dx),
        w * 0.58,
        depth - 1,
      )
    }
  }
  if (kind === 1) {
    for (let i = 0; i < 44; i++) {
      const y = 70 + random() * 780
      twig(
        256,
        y,
        (i % 2 ? 1 : -1) * (45 + random() * 89),
        random() * 136 - 98,
        5 + random() * 5,
        3,
      )
    }
  } else {
    for (let i = 0; i < 100; i++) {
      const y = 945 - i * 9,
        x = 256 + (random() - 0.5) * 35
      const length = (i % 2 ? 1 : -1) * (30 + y * 0.21) * (0.36 + random() * 0.59)
      const drop = 20 + random() * 93
      for (let j = 0; j < 24; j++) {
        const t = j / 24,
          u = x + t * length,
          v = y + drop * t * t
        for (let n = 0; n < 6; n++)
          line(
            u,
            v,
            u + random() * 36 - 18,
            v + random() * 55,
            3 + random() * 5,
            n % 2 ? '#182e30' : '#304342',
          )
      }
      const thickness = (kind === 2 ? 35 : 13) * (0.6 + random())
      for (let j = 0; j < 23; j++) {
        const t = j / 23,
          u = x + t * length,
          v = y + drop * t * t + random() * 7
        const w = thickness * (0.7 + random() * 0.45)
        line(u, v, u + length / 20, v + 3, w, '#758599')
        line(
          u,
          v - w * 0.27,
          u + length / 20,
          v - w * 0.25,
          w * 0.86,
          i % 3 ? '#d8e2eb' : '#b1c2d4',
        )
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const foliage = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  foliage.onBeforeCompile = (shader) => {
    // Fade the crossed canopy cards as they intersect the first-person camera.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `float branchVisibility=smoothstep(.86,2.38,length(vViewPosition));
    float pixelNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(branchVisibility<pixelNoise) discard;
    #include <alphatest_fragment>`,
    )
    shader.uniforms.wind = climate.wind
    shader.uniforms.storm = climate.storm
    shader.vertexShader =
      'uniform float wind, storm;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    transformed.x+=sin(wind*1.6+instanceMatrix[3].x)*uv.y*uv.y*(.09+.26*storm);`,
      )
  }
  return foliage
}

export function winter(
  scene: T.Scene,
  bike: T.Group,
  trees: ForestTree[],
  trail: (z: number) => number,
  random: () => number,
) {
  scene.background = new T.Color(0x899ab5)
  scene.fog = new T.FogExp2(0x617493, 0.051)
  const groups: ForestTree[][] = [[], [], []]
  for (const tree of trees) groups[random() < 0.43 ? 1 : 0].push(tree)
  for (let z = -102; z < 102 + forestStartZ; z += 0.85) {
    if (clearing(0, z)) continue
    for (const side of [-1, 1]) {
      // Leave the trailhead shelter and the camera approach clear of roadside spruce.
      const setback =
        side === 1
          ? 3.6 * (1 - T.MathUtils.smoothstep(Math.abs(z - forestStartZ - 5), 2, 6))
          : 6.5 * (1 - T.MathUtils.smoothstep(Math.abs(z - forestStartZ), 5, 9))
      const x = trail(z) + side * (2.45 + random() * 1.9 + setback)
      if (shore(x, z) || clearing(x, z)) continue
      groups[2].push({ x, z, size: 0.14 + random() * 0.26 })
      if (random() < 0.55) {
        const tree = { x: x + side * 1.6, z, size: 1 + random() * 0.6 }
        if (shore(tree.x, z) || clearing(tree.x, z)) continue
        trees.push(tree)
        groups[random() < 0.5 ? 1 : 0].push(tree)
      }
    }
  }
  // Two staggered rows leave a walking path along the left wall of the cabin.
  for (let i = 0; i < 10; i++) {
    const spruce = { x: -15 + i, z: -80 + (i % 2) * 0.74, size: 0.47 + (i % 3) * 0.07 }
    groups[2].push(spruce)
    trees.push(spruce)
  }
  // Close the sightline from the road while keeping the route beside the cabin open.
  for (const [x, z] of [
    [-5, -80.45],
    [-4.3, -79.4],
    [-3.4, -78.8],
    [-5.7, -84.6],
    [-5, -85.6],
    [-5.7, -86.7],
  ]) {
    const spruce = { x, z, size: 0.56 }
    groups[2].push(spruce)
    trees.push(spruce)
  }
  const dummy = new T.Object3D()
  const tiles: { mesh: T.InstancedMesh; x: number; z: number }[] = []
  function batch(
    items: ForestTree[],
    geometry: T.BufferGeometry,
    material: T.Material,
    count: number,
    height: number,
  ) {
    const blocks = new Map<number, ForestTree[]>()
    for (const tree of items) {
      const key = Math.floor(tree.x / 36) * 1024 + Math.floor(tree.z / 36)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(tree)
    }
    for (const block of blocks.values()) {
      const mesh = new T.InstancedMesh(geometry, material, block.length * count)
      tiles.push({
        mesh,
        x: 36 * Math.floor(block[0].x / 36) + 18,
        z: 36 * Math.floor(block[0].z / 36) + 18,
      })
      block.forEach(({ x, z, size }, i) => {
        const angle = random() * Math.PI
        dummy.position.set(x, height * size - 0.08, z)
        dummy.scale.setScalar(size)
        for (let j = 0; j < count; j++) {
          dummy.rotation.y = angle + (j * Math.PI) / count
          dummy.updateMatrix()
          mesh.setMatrixAt(i * count + j, dummy.matrix)
        }
      })
      scene.add(mesh)
      mesh.visible = false
    }
  }
  const trunks = new T.CylinderGeometry(0.065, 0.21, 12, 7)
  const birches = new Set(groups[1])
  batch(groups[1], trunks, birchBark(), 1, 6)
  batch(
    trees.filter((t) => !birches.has(t)),
    trunks,
    new T.MeshLambertMaterial({ color: 0x413c39 }),
    1,
    6,
  )
  groups.forEach((items, i) =>
    batch(items, new T.PlaneGeometry(i === 2 ? 7 : 5, 12), canopy(random, i), 3, 6),
  )

  // Bake tree shadows once into the snow. No per-frame shadow pass on phones.
  const cover = new Float32Array(256 * (220 + forestStartZ))
  for (const tree of trees) {
    const len = Math.round(5 * tree.size)
    for (let dz = -2; dz <= len + 1; dz++) {
      const row = Math.floor(tree.z) + dz + 110
      for (let dx = -3; dx <= len + 3; dx++) {
        const d = Math.hypot(dx - dz, (dz - len * 0.38) * 0.49)
        const weight = Math.max(0, 1 - d / (2.45 * tree.size))
        const j = row * 256 + Math.floor(tree.x) + dx + 128
        cover[j] = Math.max(cover[j], weight)
      }
    }
  }
  function shadeAt(x: number, z: number) {
    const i = (Math.floor(z) + 110) * 256 + Math.floor(x) + 128
    const u = x - Math.floor(x),
      v = z - Math.floor(z)
    return T.MathUtils.lerp(
      T.MathUtils.lerp(cover[i] || 0, cover[i + 1] || 0, u),
      T.MathUtils.lerp(cover[i + 256] || 0, cover[i + 257] || 0, u),
      v,
    )
  }
  // Concentrate terrain vertices near the trail to resolve the narrow ruts.
  const ground = new T.PlaneGeometry(1, 1, 160, 900)
  ground.rotateX(-Math.PI / 2)
  const positions = ground.attributes.position,
    colors = []
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i) * (220 + forestStartZ) + forestStartZ / 2,
      k = (i % 161) - 80
    const d =
      Math.abs(k) <= 50 ? k * 0.065 : Math.sign(k) * (3.25 + Math.pow(Math.abs(k) - 50, 1.4))
    const x = trail(z) + d
    const edge = T.MathUtils.smoothstep(Math.abs(d), 0.68, 2.7)
    const rut = Math.exp(-(((Math.abs(d) - 0.32) / 0.115) ** 2))
    const ripple = Math.sin(x * 3 + z) * Math.cos(z * 2.7) + Math.sin(z * 0.73 + x)
    const h =
      edge * (0.23 + 0.085 * ripple) -
      rut * 0.077 +
      0.006 * ripple +
      random() * (0.005 + edge * 0.05)
    ground.attributes.uv.setXY(i, d / 4, z / 4)
    positions.setXYZ(i, x, h * T.MathUtils.smoothstep(lakeDistance(x, z), 21, 24), z)
    const drift = Math.sin(z * 1.6 + x * 0.84 + 0.7 * ripple) * Math.sin(z * 0.73 + x * 0.4)
    const ridge = Math.exp(-(((Math.abs(d) - 0.49) / 0.1) ** 2))
    const shade =
      0.91 -
      0.18 * edge +
      0.045 * ripple +
      random() * 0.05 -
      0.29 * rut +
      0.08 * ridge +
      0.049 * drift
    const shadow = shadeAt(x, z)
    colors.push(
      shade * (0.86 - 0.48 * shadow),
      shade * (0.94 - 0.42 * shadow),
      shade * (1 - 0.28 * shadow),
    )
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const grains = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < 256 * 256; i++) {
    const value = 205 + Math.floor(random() * 51)
    grains.set([value, value, value, 255], i * 4)
  }
  const powder = new T.DataTexture(grains, 256, 256)
  powder.wrapS = powder.wrapT = T.RepeatWrapping
  powder.generateMipmaps = true
  powder.minFilter = T.LinearMipmapLinearFilter
  powder.magFilter = T.LinearFilter
  powder.anisotropy = 4
  powder.needsUpdate = true
  scene.add(new T.Mesh(ground, new T.MeshLambertMaterial({ vertexColors: true, map: powder })))
  // Follow the ruts with a soft contact shadow, without rendering a shadow map.
  const surface = snowSurface(positions)
  const showDetails = understory(scene, surface, trees)
  const footprint = new T.PlaneGeometry(1.65, 3.8, 12, 22)
  footprint.rotateX(-Math.PI / 2)
  const vertices = footprint.attributes.position
  const shade = new T.BufferAttribute(new Float32Array(vertices.count * 4), 4)
  for (let i = 0; i < vertices.count; i++) {
    const r = (vertices.getX(i) / 0.78) ** 2 + (vertices.getZ(i) / 1.88) ** 2
    shade.setXYZW(i, 0.022, 0.038, 0.066, 0.58 * Math.max(0, 1 - r) ** 2)
  }
  footprint.setAttribute('color', shade)
  const shadow = new T.Mesh(
    footprint,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  )
  bike.add(shadow)
  let lastX = NaN,
    lastZ = NaN,
    lastAngle = NaN
  function moveShadow() {
    const { x, z } = bike.position,
      angle = bike.rotation.y
    if (x === lastX && z === lastZ && angle === lastAngle) return
    lastX = x
    lastZ = z
    lastAngle = angle
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getX(i),
        v = vertices.getZ(i)
      vertices.setY(i, surface(x + c * u + s * v, z - s * u + c * v) + 0.012)
    }
    vertices.needsUpdate = true
  }
  const lamp = new T.SpotLight(0xfff9ed, 44, 16, 0.68, 0.85, 1.35)
  lamp.position.set(0, 1.07, -1)
  lamp.target.position.set(0, 0, -6)
  bike.add(lamp, lamp.target)

  const flakes = new Float32Array(900 * 3)
  for (let i = 0; i < flakes.length; i++) flakes[i] = random() * 19 - 9.5
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(flakes, 3))
  const snow = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xeff8ff,
      map: snowflake(),
      size: 0.045,
      opacity: 0.66,
      transparent: true,
      depthWrite: false,
    }),
  )
  snow.frustumCulled = false
  scene.add(snow)
  function update(p: T.Vector3, dt: number) {
    // Plane rows run from negative to positive Z after rotation. Keep the full
    // height grid for physics, submit only the rows inside the fog horizon.
    const rows = ground.parameters.heightSegments,
      indices = ground.parameters.widthSegments * 6
    const center = rows * (0.5 + (p.z - forestStartZ / 2) / (220 + forestStartZ))
    const reach = climate.reach,
      span = (rows * reach) / (220 + forestStartZ)
    const first = Math.max(0, Math.floor(center - span)),
      end = Math.min(rows, Math.ceil(center + span))
    ground.setDrawRange(first * indices, (end - first) * indices)
    for (const tile of tiles) {
      const dx = Math.max(0, Math.abs(tile.x - p.x) - 18),
        dz = Math.max(0, Math.abs(tile.z - p.z) - 18)
      tile.mesh.visible = dx * dx + dz * dz < reach * reach
    }
    showDetails(p)
    moveShadow()
    const count = Math.floor((climate.particles * climate.snow * flakes.length) / 3)
    geometry.setDrawRange(0, count)
    for (let i = 0; i < count * 3; i++) {
      const center = i % 3 === 0 ? p.x : i % 3 === 1 ? p.y : p.z
      flakes[i] += dt * (i % 3 === 1 ? -1.35 : 0.23 + climate.storm.value * 2.7)
      flakes[i] -= 19 * Math.round((flakes[i] - center) / 19)
    }
    geometry.attributes.position.needsUpdate = true
  }
  return { update, ground: surface }
}
