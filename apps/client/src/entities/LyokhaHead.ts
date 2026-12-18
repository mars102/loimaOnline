import * as T from 'three'
export function createLyokhaHead() {
  const skin = 0xd29974,
    hat = 0x191b21,
    white = 0xe6edf7
  const sphere = new T.SphereGeometry(1, 24, 16)
  function oval(
    parent: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(sphere, new T.MeshStandardMaterial({ color }))
    parent.add(m)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  const face = new T.Group()
  face.name = 'Лицо Лёхи'
  const beard = 0x39251d
  oval(face, skin, 0, 0.026, -0.036, 0.143, 0.193, 0.153)
  oval(face, beard, 0, -0.061, -0.026, 0.144, 0.139, 0.149)
  oval(face, beard, 0, -0.127, 0.053, 0.104, 0.082, 0.084)
  const eyes: T.Group[] = []
  for (const s of [-1, 1]) {
    oval(face, skin, s * 0.141, 0.002, -0.04, 0.024, 0.044, 0.024)
    oval(face, 0xa66850, s * 0.15, 0.004, -0.027, 0.011, 0.024, 0.014)
    oval(face, skin, s * 0.059, -0.014, 0.078, 0.063, 0.054, 0.039)
    oval(face, 0xb87e5b, s * 0.054, 0.038, 0.102, 0.044, 0.026, 0.014)
    const eye = new T.Group()
    eye.position.set(s * 0.055, 0.037, 0.113)
    eye.rotation.y = s * 0.28
    face.add(eye)
    eyes.push(eye)
    oval(eye, 0xe2d6c6, 0, 0, 0, 0.024, 0.009, 0.006)
    oval(eye, 0x483225, -s * 0.003, 0, 0.005, 0.009, 0.009, 0.003)
    oval(eye, 0x171311, -s * 0.003, 0, 0.008, 0.005, 0.006, 0.002)
    oval(eye, white, -0.005, 0.003, 0.01, 0.002, 0.002, 0.001)
    oval(face, beard, s * 0.055, 0.064, 0.111, 0.044, 0.009, 0.008).rotation.z = s * 0.1
    oval(face, 0xbd8161, s * 0.016, -0.016, 0.134, 0.015, 0.013, 0.012)
    oval(face, beard, s * 0.024, -0.047, 0.139, 0.034, 0.013, 0.012).rotation.z = -s * 0.23
    oval(face, 0x29352f, s * 0.147, -0.185, -0.04, 0.073, 0.133, 0.16).rotation.z = -s * 0.52
  }
  oval(face, skin, 0, 0.018, 0.116, 0.018, 0.059, 0.02)
  oval(face, skin, 0, -0.009, 0.136, 0.021, 0.022, 0.021)
  oval(face, 0xa35849, 0, -0.066, 0.136, 0.04, 0.013, 0.007)
  const mouth = oval(face, 0x311a16, 0, -0.063, 0.143, 0.035, 0.005, 0.005)
  oval(face, hat, 0, 0.166, -0.05, 0.162, 0.133, 0.174)
  const brim = new T.Mesh(
    new T.CylinderGeometry(0.17, 0.17, 0.071, 32),
    new T.MeshStandardMaterial({ color: hat }),
  )
  brim.position.set(0, 0.119, -0.042)
  face.add(brim)
  for (let i = 0; i < 56; i++) {
    const a = (i * Math.PI) / 28
    oval(
      face,
      0x303036,
      0.168 * Math.sin(a),
      0.12,
      0.168 * Math.cos(a) - 0.042,
      0.006,
      0.035,
      0.006,
    )
  }
  const hairs = new T.InstancedMesh(
    new T.ConeGeometry(0.0025, 0.026, 4),
    new T.MeshStandardMaterial({ color: 0x261c19 }),
    420,
  )
  const strand = new T.Object3D()
  for (let i = 0; i < 420; i++) {
    const a = (Math.random() - 0.5) * 2.85,
      b = Math.random() * 1.25
    strand.position.set(
      0.145 * Math.sin(a) * Math.cos(b),
      -0.064 - 0.14 * Math.sin(b),
      0.15 * Math.cos(a) * Math.cos(b) - 0.025,
    )
    strand.rotation.set(2.85, 0, Math.sin(a) * 0.5)
    strand.updateMatrix()
    hairs.setMatrixAt(i, strand.matrix)
  }
  face.add(hairs)

  function animate(time: number, talking: boolean) {
    for (const eye of eyes)
      eye.scale.y = 1 - 0.96 * Math.pow(Math.max(0, Math.cos(time * 1.9 + 1)), 160)
    mouth.scale.y = talking ? 0.009 + 0.006 * Math.sin(time * 29) : 0.003
  }
  return { face, animate }
}
