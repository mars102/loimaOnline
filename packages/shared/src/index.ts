export const trail = (z: number) =>
  6 * Math.sin(z * 0.075) * Math.min(1, Math.max(0, (Math.abs(z) - 22) / 20))
export const isCabinExit = (x: number, z: number) => Math.abs(x) < 0.49 && z > 2.8
export const isQuestEntrance = (x: number, z: number) =>
  Math.abs(x + 10.1) < 1.1 && z > 17 && z < 18.12
