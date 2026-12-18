import * as T from 'three'

type Shape = (
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
) => T.Mesh
export function decorate(
  outside: T.Group,
  door: T.Group,
  room: T.Scene,
  box: Shape,
  oval: Shape,
  cylinder: (
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ) => T.Mesh,
) {
  const lights = [0xff4333, 0xffd469, 0x55ffb4, 0x62bcff].map(
    (color) => new T.MeshBasicMaterial({ color, toneMapped: false }),
  )
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!,
    gradient = c.createRadialGradient(32, 32, 1, 32, 32, 32)
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(0.24, '#ffffff60')
  gradient.addColorStop(1, '#ffffff00')
  c.fillStyle = gradient
  c.fillRect(0, 0, 64, 64)
  const texture = new T.CanvasTexture(canvas)
  const halos = lights.map(
    (m) =>
      new T.SpriteMaterial({
        map: texture,
        color: m.color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
  )
  const bulb = new T.SphereGeometry(1, 8, 6)
  function strand(
    parent: T.Object3D,
    n: number,
    path: (t: number) => [number, number, number],
    r: number,
  ) {
    const points = []
    for (let i = 0; i <= n; i++) {
      const p = new T.Vector3(...path(i / n))
      points.push(p)
      const lamp = new T.Mesh(bulb, lights[i % 4])
      lamp.position.copy(p)
      lamp.scale.setScalar(r)
      const halo = new T.Sprite(halos[i % 4])
      halo.position.copy(p)
      halo.scale.setScalar(r * 10)
      parent.add(lamp, halo)
    }
    parent.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), n * 2, 0.009, 5),
        new T.MeshStandardMaterial({ color: 0x142623 }),
      ),
    )
  }
  const sag = (t: number) => 0.22 * Math.abs(Math.sin(t * Math.PI * 4))
  strand(outside, 48, (t) => [-3.72 + 6.14 * t, 2.59 - sag(t), 0.82], 0.039)
  for (const s of [-1, 1]) {
    strand(outside, 30, (t) => [-0.65 + 3.12 * s, 2.57 - sag(t), 0.8 - t * 5.5], 0.037)
    strand(outside, 14, (t) => [s * 0.57, 0.21 + t * 2.13, 0.14], 0.032)
  }
  const wreath = new T.Mesh(
    new T.TorusGeometry(0.23, 0.067, 10, 42),
    new T.MeshStandardMaterial({ color: 0x125939 }),
  )
  wreath.position.set(0, 1.58, 0.2)
  door.add(wreath)
  for (const s of [-1, 1])
    oval(door, 0xbe1723, s * 0.077, 1.36, 0.27, 0.09, 0.054, 0.03).rotation.z = s * 0.48
  strand(room, 36, (t) => [-2.65 + t * 5.3, 2.32 - sag(t), -1.79], 0.024)
  const tree = new T.Group()
  tree.position.set(1.43, 0, -1.16)
  room.add(tree)
  cylinder(tree, 0x673c21, 0, 0.26, 0, 0.093, 0.48)
  const branch = new T.ConeGeometry(1, 1, 7)
  for (let j = 0; j < 8; j++) {
    const radius = 0.67 - 0.069 * j,
      y = 0.38 + j * 0.205
    const green = new T.MeshStandardMaterial({ color: j % 2 ? 0x125735 : 0x10452e })
    const core = new T.Mesh(branch, green)
    core.position.y = y + 0.22
    core.scale.set(radius * 0.88, 0.58, radius * 0.88)
    tree.add(core)
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 + j * 0.8
      const tip = new T.Mesh(branch, green)
      tip.scale.set(0.12, radius * 0.9, 0.12)
      tip.position.set(Math.sin(a) * radius * 0.6, y + 0.075, Math.cos(a) * radius * 0.6)
      tip.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(Math.sin(a), -0.45, Math.cos(a)).normalize(),
      )
      tree.add(tip)
      if (i % 4 === 0)
        oval(
          tree,
          [0xc92328, 0xffb52b, 0xc3e6ff][(i + j) % 3],
          Math.sin(a) * radius,
          y,
          Math.cos(a) * radius,
          0.062,
          0.07,
          0.062,
        )
    }
  }
  strand(
    tree,
    74,
    (t) => {
      const a = 32 * t,
        r = 0.735 - 0.59 * t
      return [r * Math.sin(a), 0.44 + t * 1.52, r * Math.cos(a)]
    },
    0.026,
  )
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.077 : 0.166
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
  }
  const star = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }),
    lights[1],
  )
  star.position.y = 2.16
  tree.add(star)
  for (const s of [-1, 1]) {
    box(tree, s < 0 ? 0xab1b24 : 0x235c82, s * 0.28, 0.2, 0.39, 0.39, 0.26, 0.32)
    box(tree, 0xfab644, s * 0.28, 0.2, 0.39, 0.065, 0.27, 0.33)
  }
  return (time: number) =>
    halos.forEach((m, i) => (m.opacity = 0.66 + 0.32 * Math.sin(time * 2.6 + i * 1.6)))
}
