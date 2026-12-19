import * as T from 'three'
import type { Ground } from './Impacts'

// A shaded depression inside an uneven raised rim, shared by all flocks.
export function snowHoles(scene: T.Scene, ground: Ground, birds: number) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const segments = 18
  const profile = [
    [0, 0.013, 0x35485f],
    [0.38, 0.018, 0x526986],
    [0.53, 0.048, 0x839bb7],
    [0.64, 0.085, 0xeaf4ff],
    [0.79, 0.067, 0xf6fcff],
    [1, -0.018, 0xc3d6e8],
  ]
  for (const [row, [radius, height, tint]] of profile.entries()) {
    const color = new T.Color(tint)
    for (let i = 0; i < segments; i++) {
      const a = (i * 2 * Math.PI) / segments
      const r = radius * (1 + 0.08 * Math.sin(5 * a) + 0.045 * Math.sin(7 * a))
      positions.push(
        0.34 * r * Math.cos(a),
        height * (1 + 0.23 * Math.cos(a * 4) + 0.17 * Math.sin(a)),
        0.26 * r * Math.sin(a),
      )
      colors.push(color.r, color.g, color.b)
      if (row) {
        const k = row * segments + i,
          n = row * segments + ((i + 1) % segments)
        indices.push(k - segments, n - segments, k, k, n - segments, n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const holes = new T.InstancedMesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true }),
    birds * 2,
  )
  holes.name = 'Лунки куропаток'
  holes.count = 0
  scene.add(holes)
  const stamp = new T.Object3D()
  function place(index: number, x: number, z: number) {
    stamp.position.set(x, ground(x, z), z)
    stamp.rotation.y = index * 2.4
    stamp.updateMatrix()
    holes.setMatrixAt(index, stamp.matrix)
    holes.count = Math.max(index + 1, holes.count)
    holes.instanceMatrix.needsUpdate = true
    holes.boundingSphere = null
  }
  // The first half holds occupied holes, the second keeps the last takeoff sites.
  let previous = 0
  return {
    place,
    leave(x: number, z: number) {
      place(birds + previous, x, z)
      previous = (previous + 1) % birds
    },
    reset() {
      previous = holes.count = 0
    },
  }
}
