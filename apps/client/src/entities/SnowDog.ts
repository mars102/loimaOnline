import * as T from 'three'
export function snowBike() {
  const bike = new T.Group()
  const black = 0x20232b,
    steel = 0x89949c,
    rubber = 0x11151c
  function part(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    round = false,
  ) {
    const geometry = round
      ? new T.CylinderGeometry(w / 2, w / 2, h, 16)
      : new T.BoxGeometry(w, h, d)
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.65 }))
    mesh.position.set(x, y, z)
    bike.add(mesh)
    return mesh
  }
  part(0.58, 0.24, 1.56, 0, 0.15, 0.28, rubber)
  for (let i = 0; i < 20; i++) part(0.61, 0.26, 0.034, 0, 0.14, -0.47 + i * 0.08, black)
  part(0.7, 0.06, 1.7, 0, 0.31, 0.28, steel)
  part(0.53, 0.38, 0.48, 0, 0.53, 0.26, black)
  part(0.32, 0.23, 0.12, 0, 0.5, 0.5, steel)
  for (let i = 0; i < 8; i++) part(0.015, 0.14, 0.02, -0.11 + i * 0.031, 0.5, 0.57, rubber)
  part(0.56, 0.3, 0.49, 0, 0.49, 0.83, steel)
  part(0.59, 0.045, 0.52, 0, 0.66, 0.83, black)
  part(0.105, 0.32, 0, -0.17, 0.84, 0.9, steel, true).name = 'Термос'
  part(0.108, 0.047, 0, -0.17, 1.02, 0.9, 0xb32624, true).name = 'Крышка термоса'
  part(0.36, 0.14, 0.36, 0, 0.72, -0.27, black)
  part(0.16, 0.4, 0.18, 0, 0.52, -0.27, steel)
  part(0.08, 0.84, 0.08, 0, 0.68, -0.91, black).rotation.x = 0.17
  function handle(width: number, diameter: number, x: number, color: number) {
    part(diameter, width, 0, x, 1.09, -0.84, color, true).rotation.z = Math.PI / 2
  }
  handle(0.88, 0.036, 0, steel)
  part(0.21, 0.105, 0.09, 0, 1.1, -0.84, black)
  part(0.15, 0.055, 0.01, 0, 1.11, -0.79, 0x97bfc4)
  for (const s of [-1, 1]) {
    handle(0.21, 0.055, s * 0.36, rubber)
    for (let i = 0; i < 9; i++) handle(0.008, 0.059, s * (0.27 + i * 0.021), black)
    part(0.026, 0.06, 0.065, s * 0.24, 1.09, -0.84, 0xc82820)
    part(0.17, 0.05, 0.97, s * 0.32, 0.04, -0.96, black)
    part(0.17, 0.05, 0.27, s * 0.32, 0.105, -1.55, black).rotation.x = 0.55
    part(0.05, 0.29, 0.05, s * 0.32, 0.19, -0.91, steel)
    part(0.032, 0.032, 0.58, s * 0.33, 0.56, 0.81, steel)
    for (const z of [0.54, 1.08]) part(0.032, 0.24, 0.032, s * 0.33, 0.44, z, steel)
  }
  part(0.68, 0.05, 0.06, 0, 0.31, -0.91, steel)
  part(0.1, 0.05, 0.55, 0, 0.3, -0.67, black)
  part(0.66, 0.032, 0.032, 0, 0.56, 1.08, steel)
  return bike
}
