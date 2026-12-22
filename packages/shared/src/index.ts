export const forestStartZ = 168
export function trail(z: number) {
  if (z <= 0) return 6 * Math.sin(z * 0.075) * Math.min(1, Math.max(0, (-z - 22) / 20))
  // Ease into both straight sections, including the bear crossing.
  const d = forestStartZ - z - 22
  if (d <= 0) return 0
  const fade = (v: number) => Math.sin((Math.min(1, v / 28) * Math.PI) / 2) ** 2
  return (7 * Math.sin(d * 0.061) + 2.4 * Math.sin(d * 0.107)) * fade(d) * fade(z)
}
export const isCabinExit = (x: number, z: number) => Math.abs(x) < 0.49 && z > 2.8
export const isQuestEntrance = (x: number, z: number) =>
  Math.abs(x + 10.1) < 1.1 && z > 17 && z < 18.12

// The client continues the same random stream for the decorative snowfield.
export function forestLayout() {
  const trees: { x: number; z: number; size: number }[] = []
  const clearing = (x: number, z: number) =>
    Math.hypot(x, z + 82) < 10 || (x > -16 && x < -3 && z > -95 && z < -78)
  const atHut = (x: number, z: number, r: number) =>
    Math.abs(x + 61) < 2.4 + r && Math.abs(z + 47) < 2 + r
  const shore = (x: number, z: number) =>
    Math.hypot(x + 39, z + 52) < 20 || (x > -25 && x < -3 && Math.abs(z + 52) < 3)
  const denDistance = (x: number, z: number) => Math.hypot(x - 21, z + 71)
  let seed = 127
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  for (let i = 0; i < Math.round((2400 * (212 + forestStartZ)) / 212); i++) {
    const x = random() * 212 - 106,
      z = random() * (212 + forestStartZ) - 106
    if (!clearing(x, z) && Math.abs(x - trail(z)) > 3.1 && x * x + (z - forestStartZ) ** 2 > 25)
      trees.push({ x, z, size: 0.5 + random() * 0.78 })
  }
  for (let i = trees.length - 1; i >= 0; i--)
    if (
      (Math.abs(trees[i].x + 4.4) < 3.5 && Math.abs(trees[i].z - forestStartZ) < 3.5) ||
      atHut(trees[i].x, trees[i].z, 1.5) ||
      shore(trees[i].x, trees[i].z) ||
      denDistance(trees[i].x, trees[i].z) < 8
    )
      trees.splice(i, 1)
  return { trees, random }
}
