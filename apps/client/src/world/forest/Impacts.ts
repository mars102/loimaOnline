import * as T from 'three'
import type { ForestTree } from './winter'

export type Ground = (x: number, z: number) => number

// Sample the same two triangles as the snow mesh, including ruts and drifts.
export function snowSurface(pos: T.BufferAttribute | T.InterleavedBufferAttribute): Ground {
  const width = 161
  return (x, z) => {
    const row = T.MathUtils.clamp((z - pos.getZ(0)) / (pos.getZ(width) - pos.getZ(0)), 0, 899.999)
    const start = Math.floor(row) * width,
      v = row % 1
    const local = x - v * (pos.getX(start + width) - pos.getX(start))
    let l = start,
      r = start + width - 1
    while (r - l > 1) {
      const mid = (l + r) >> 1
      if (pos.getX(mid) < local) l = mid
      else r = mid
    }
    const u = T.MathUtils.clamp((local - pos.getX(l)) / (pos.getX(r) - pos.getX(l)), 0, 1)
    return u + v <= 1
      ? pos.getY(l) * (1 - u - v) + pos.getY(r) * u + pos.getY(l + width) * v
      : pos.getY(r + width) * (u + v - 1) + pos.getY(r) * (1 - v) + pos.getY(l + width) * (1 - u)
  }
}

export function forestImpacts(scene: T.Scene, ground: Ground, software: boolean) {
  const sphere = new T.IcosahedronGeometry(1, 0)
  function batch(name: string, color: number, limit: number) {
    const material = new T.MeshBasicMaterial({ color })
    const mesh = new T.InstancedMesh(sphere, material, limit)
    mesh.frustumCulled = false
    mesh.count = 0
    const group = new T.Group()
    const root = software ? group : mesh
    root.name = name
    scene.add(root)
    const dummy = new T.Object3D()
    function set(i: number, p: T.Vector3, r: number, height: number) {
      dummy.position.copy(p)
      dummy.scale.set(r, height, r * 0.86)
      dummy.rotation.y = i * 2.39
      dummy.updateMatrix()
      if (software) {
        if (!group.children[i]) group.add(new T.Mesh(sphere, material))
        const child = group.children[i]
        child.matrixAutoUpdate = false
        child.matrix.copy(dummy.matrix)
        child.visible = true
      } else mesh.setMatrixAt(i, dummy.matrix)
    }
    function finish(n: number) {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
      if (software)
        for (let i = n; i < group.children.length; i++) group.children[i].visible = false
      root.visible = n > 0
    }
    return { set, finish, limit }
  }
  const powder = batch('Falling snow', 0xe8f5ff, 240)
  const drops = batch('Blood spray', 0xb21820, 180)
  const stains = batch('Blood on snow', 0x791019, 1024)
  const particles: { p: T.Vector3; v: T.Vector3; r: number; blood: boolean; delay: number }[] = []
  let total = 0
  function stain(p: T.Vector3, r: number) {
    p.y = ground(p.x, p.z) + 0.007
    stains.set(total++ % stains.limit, p, r, 0.009 + r * 0.12)
    stains.finish(Math.min(total, stains.limit))
  }
  function blood(point: T.Vector3, direction: T.Vector3, large = false) {
    const n = large ? 24 : 12
    for (let i = 0; i < n; i++) {
      const v = direction.clone().multiplyScalar(Math.random() * 1.7)
      v.x += Math.random() * 1.9 - 0.95
      v.z += Math.random() * 1.9 - 0.95
      v.y = Math.random() * 2.2
      particles.push({
        p: point.clone(),
        v,
        r: (large ? 0.016 : 0.009) * (1 + Math.random()),
        blood: true,
        delay: 0,
      })
    }
  }
  function snow(tree: ForestTree, height: number) {
    const count = software ? 22 : 64
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = 0.22 + Math.random() * Math.min(1.35, tree.size)
      const p = new T.Vector3(
        tree.x + Math.sin(a) * r,
        Math.max(height + 0.3, 2.4 * tree.size) + Math.random() * 1.9 * tree.size,
        tree.z + Math.cos(a) * r,
      )
      const v = new T.Vector3(Math.sin(a) * 0.58, -Math.random(), Math.cos(a) * 0.58)
      particles.push({
        p,
        v,
        r: i % 4 === 0 ? 0.085 + Math.random() * 0.075 : 0.02 + Math.random() * 0.038,
        blood: false,
        delay: Math.random() * 0.32,
      })
    }
  }
  function shed(point: T.Vector3, velocity: T.Vector3) {
    for (let i = 0; i < (software ? 18 : 54); i++) {
      const drift = 0.32 + Math.random() * 0.61
      const p = point.clone()
      p.x += Math.random() * 1.28 - 0.64
      p.y += Math.random() * 0.46
      p.z += Math.random() * 0.38 - 0.19
      const v = velocity.clone().multiplyScalar(drift)
      v.x += Math.random() * 2 - 1
      v.y = Math.random() * 1.6 - 0.4
      particles.push({
        p,
        v,
        r: i % 7 === 0 ? 0.036 : 0.006 + Math.random() * 0.014,
        blood: false,
        delay: 0,
      })
    }
  }
  function update(dt: number) {
    if (!particles.length) return
    let white = 0,
      red = 0
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i]
      q.delay -= dt
      if (q.delay > 0) continue
      q.v.y -= dt * (q.blood || q.r > 0.08 ? 9.81 : 5.2)
      q.p.addScaledVector(q.v, dt)
      if (q.p.y <= ground(q.p.x, q.p.z)) {
        if (q.blood) stain(q.p, q.r * (1 + Math.random() * 1.7))
        particles.splice(i, 1)
      } else if (q.blood) {
        if (red < drops.limit) drops.set(red++, q.p, q.r, q.r * 1.35)
      } else if (white < powder.limit) powder.set(white++, q.p, q.r, q.r * 0.74)
    }
    powder.finish(white)
    drops.finish(red)
  }
  function reset() {
    particles.length = total = 0
    for (const pool of [powder, drops, stains]) pool.finish(0)
  }
  reset()
  return { blood, snow, shed, update, reset }
}
