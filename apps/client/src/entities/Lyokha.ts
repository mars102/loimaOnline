import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createLyokhaHead } from './LyokhaHead'

export function createLyokha() {
  const man = new T.Group(),
    torso = new T.Group(),
    arms = new T.Group()
  man.name = 'Лёха'
  man.add(torso)
  torso.position.y = 0.86
  torso.add(arms)
  arms.position.y = 0.5
  const { face, animate } = createLyokhaHead()
  torso.add(face)
  face.position.set(0, 0.778, 0.057)
  face.scale.setScalar(0.9)
  const coat = 0x354037,
    seam = 0x1e2926,
    cloth = 0x455448,
    pants = 0x273037,
    boots = 0x251f1e,
    steel = 0x35383e
  const sphere = new T.SphereGeometry(1, 16, 12)
  const materials = new Map<number, T.MeshStandardMaterial>()
  function part(
    group: T.Group,
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: color === steel ? 0.36 : 0.85 }),
      )
    const m = new T.Mesh(geometry, materials.get(color))
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  function oval(
    g: T.Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = part(g, sphere, c, x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  function box(
    g: T.Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.014,
  ) {
    return part(g, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z)
  }
  function sleeve(a: T.Vector3, b: T.Vector3, r: number, c: number) {
    const mid = a.clone().lerp(b, 0.5)
    const m = oval(arms, c, mid.x, mid.y, mid.z, r, a.distanceTo(b) * 0.5 + r * 0.65, r)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  }
  // Overlapping padded panels, storm flap, brass zipper and bellows pockets.
  box(torso, coat, 0, 0.266, 0, 0.525, 0.69, 0.36, 0.125)
  for (let i = 0; i < 5; i++)
    box(torso, i % 2 ? 0x3e4c40 : coat, 0, 0.025 + i * 0.117, 0, 0.546, 0.166, 0.386, 0.073)
  box(torso, seam, 0, 0.221, 0.191, 0.054, 0.64, 0.018)
  box(torso, 0x948267, 0.012, 0.246, 0.202, 0.009, 0.576, 0.01)
  box(torso, 0xc0ad85, 0.012, 0.487, 0.213, 0.019, 0.053, 0.012)
  oval(torso, seam, 0, 0.54, -0.093, 0.297, 0.165, 0.211)
  const legs: { leg: T.Group; calf: T.Group; s: number }[] = []
  for (const s of [-1, 1]) {
    box(torso, cloth, s * 0.146, 0.108, 0.198, 0.177, 0.187, 0.055, 0.025).rotation.z = s * 0.07
    box(torso, seam, s * 0.146, 0.167, 0.232, 0.185, 0.06, 0.02)
    oval(torso, 0x998e70, s * 0.146, 0.166, 0.246, 0.012, 0.012, 0.006)
    box(torso, cloth, s * 0.14, 0.395, 0.185, 0.165, 0.113, 0.035)
    box(torso, seam, s * 0.14, 0.423, 0.204, 0.155, 0.01, 0.009)
    const leg = new T.Group(),
      calf = new T.Group()
    leg.position.set(s * 0.136, 0.86, s * 0.056)
    calf.position.y = -0.396
    man.add(leg)
    leg.add(calf)
    legs.push({ leg, calf, s })
    oval(leg, pants, 0, -0.183, 0, 0.125, 0.305, 0.14)
    box(leg, 0x394147, s * 0.097, -0.22, 0.012, 0.052, 0.171, 0.179, 0.023)
    oval(calf, pants, 0, -0.106, 0, 0.109, 0.212, 0.118)
    oval(calf, 0x343a3b, 0, 0, 0.071, 0.092, 0.107, 0.068)
    box(calf, boots, 0, -0.288, 0, 0.187, 0.27, 0.222, 0.056)
    box(calf, 0x3d3630, 0, -0.203, 0, 0.197, 0.046, 0.23)
    box(calf, boots, 0, -0.373, 0.069, 0.202, 0.142, 0.341, 0.064)
    box(calf, 0x111618, 0, -0.441, 0.067, 0.209, 0.045, 0.36)
    for (let j = 0; j < 3; j++)
      box(calf, 0x726454, 0, -0.313 + j * 0.034, 0.112, 0.129, 0.012, 0.017)
    const shoulder = new T.Vector3(s * 0.253, -0.025, 0)
    const elbow = new T.Vector3(s * 0.324, -0.24, s > 0 ? 0.27 : 0.158)
    const grip = new T.Vector3(s > 0 ? 0.027 : -0.105, -0.077, s > 0 ? 0.644 : 0.326)
    sleeve(shoulder, elbow, 0.116, coat)
    sleeve(elbow, grip, 0.094, cloth)
    sleeve(grip.clone().lerp(elbow, 0.26), grip, 0.079, seam)
    oval(arms, boots, grip.x, grip.y, grip.z, 0.067, 0.075, 0.084)
    for (let i = 0; i < 4; i++)
      oval(
        arms,
        0x423931,
        grip.x - s * 0.037,
        grip.y + 0.05 - i * 0.025,
        grip.z + 0.034,
        0.047,
        0.016,
        0.045,
      )
  }
  // Shoulder stock, receiver, belt box and vented barrel jacket.
  box(arms, 0x65402c, -0.109, 0.012, 0.204, 0.083, 0.122, 0.255)
  box(arms, steel, -0.106, 0.02, 0.456, 0.127, 0.144, 0.352)
  box(arms, 0x13181a, -0.106, 0.103, 0.456, 0.094, 0.035, 0.329)
  box(arms, 0x454937, -0.143, -0.132, 0.491, 0.192, 0.208, 0.175)
  box(arms, seam, -0.143, -0.065, 0.491, 0.202, 0.022, 0.184)
  for (let j = 0; j < 7; j++)
    box(arms, 0xb38a48, -0.177 - j * 0.012, 0.025 - j * j * 0.002, 0.452, 0.012, 0.021, 0.081)
  box(arms, 0x64422f, -0.076, -0.023, 0.712, 0.123, 0.082, 0.246)
  for (const [z, r, d] of [
    [0.82, 0.036, 0.49],
    [1.135, 0.024, 0.24],
    [1.258, 0.032, 0.069],
  ])
    part(arms, new T.CylinderGeometry(r, r, d, 16), steel, -0.106, 0.03, z).rotation.x = Math.PI / 2
  for (let j = 0; j < 7; j++)
    box(arms, 0x141819, -0.106, 0.033, 0.838 + j * 0.029, 0.078, 0.025, 0.014)
  box(arms, steel, -0.106, 0.078, 1.121, 0.019, 0.093, 0.028)
  const flash = new T.Mesh(
    new T.OctahedronGeometry(0.104),
    new T.MeshBasicMaterial({ color: 0xffdd85, toneMapped: false }),
  )
  flash.position.set(-0.106, 0.03, 1.37)
  flash.scale.z = 1.96
  arms.add(flash)
  const light = new T.PointLight(0xffcb74, 1.65, 2.4)
  flash.add(light)
  function pose(t: number, walk: number, talking: boolean) {
    const cycle = t * Math.PI * 3.2
    for (const { leg, calf, s } of legs) {
      const phase = s * Math.sin(cycle)
      leg.rotation.x = phase * walk * 0.39 - 0.055
      calf.rotation.x = Math.max(0, s * Math.cos(cycle)) * walk * 0.55 + 0.098
    }
    torso.position.y = 0.86 + Math.abs(Math.cos(cycle)) * 0.032 * walk + 0.005 * Math.sin(t * 4)
    torso.rotation.z = 0.028 * walk * Math.sin(cycle)
    torso.rotation.x = 0.064 + (flash.visible ? -0.038 : 0)
    arms.rotation.x = (talking ? 0.55 : 0.02) + 0.26 * walk - (flash.visible ? 0.071 : 0)
    face.rotation.x = (talking ? -0.06 : 0.025) + 0.052 * Math.sin(t * 5)
    face.rotation.y = 0.08 * Math.sin(t * 3)
    animate(t, talking && t < 2.35)
  }
  return { man, flash, pose }
}
