import * as T from 'three'

export const snow = new T.MeshStandardMaterial({
  color: 0xe1ebf6,
  roughness: 0.96,
  side: T.DoubleSide,
})

// Wrap a small volume around the player while keeping flakes in world space.
export function snowfall(scene: T.Scene, mobile: boolean) {
  const count = mobile ? 800 : 1700
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('position', positions)
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d')!
  const fade = ctx.createRadialGradient(16, 16, 2, 16, 16, 16)
  fade.addColorStop(0, 'white')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 32, 32)
  const flakes = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: new T.CanvasTexture(sprite),
      color: 0xffffff,
      size: 0.066,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  flakes.frustumCulled = false
  scene.add(flakes)
  const start = Float32Array.from({ length: count * 3 }, () => Math.random())
  const wrap = (v: number, width: number) => v - width * Math.floor(v / width + 0.5)
  let last = -Infinity
  return (now: number, p: T.Vector3) => {
    if (now - last < 1000 / (mobile ? 15 : 24)) return false
    last = now
    const t = now * 0.001
    for (let i = 0; i < count; i++) {
      const a = start[i * 3],
        b = start[i * 3 + 1],
        c = start[i * 3 + 2]
      positions.setXYZ(
        i,
        p.x + wrap(a * 26 + t * 0.36 + 0.32 * Math.sin(t + b * 35) - p.x, 26),
        p.y + wrap(b * 13 - t * (0.75 + c * 0.7) - p.y, 13),
        p.z + wrap(c * 26 + 0.19 * Math.sin(t + a * 30) - p.z, 26),
      )
    }
    positions.needsUpdate = true
    return true
  }
}
