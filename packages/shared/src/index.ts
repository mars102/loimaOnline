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
