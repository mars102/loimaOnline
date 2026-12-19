import * as T from 'three'
import { climate } from '../Weather'
import type { Ground } from '../forest/Impacts'

// Project the crossbars onto the snow without another shadow map.
export function windowPool(scene: T.Scene, x: number, z: number, ground: Ground) {
  const geometry = new T.PlaneGeometry(4.8, 4.7, 30, 30)
  geometry.rotateX(-Math.PI / 2)
  const pos = geometry.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 4), 4)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getZ(i) + 2.35
    const px = x + u,
      pz = z + v + 0.09
    pos.setXYZ(i, px, ground(px, pz) + 0.016, pz)
    const across = Math.abs(u) / (0.85 + v * 0.27)
    const smooth = T.MathUtils.smoothstep
    const edge =
      (1 - smooth(across, 0.72, 1.12)) * smooth(v, 0.52, 1.08) * (1 - smooth(v, 2.4, 4.55))
    const bars =
      (0.32 + 0.68 * smooth(across, 0, 0.2)) * (0.36 + 0.64 * smooth(Math.abs(v - 1.87), 0, 0.22))
    colors.setXYZW(i, 1, 0.41, 0.095, edge * bars)
  }
  geometry.setAttribute('color', colors)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const pool = new T.Mesh(geometry, mat)
  pool.name = 'Свет из окна'
  scene.add(pool)
  return () => {
    mat.opacity = 0.48 * (1 - climate.day.value)
    pool.visible = mat.opacity > 0.01
  }
}
