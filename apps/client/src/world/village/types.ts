import type * as T from 'three'
export interface Footprint {
  x: number
  z: number
  w: number
  d: number
  angle: number
  label?: string
  shop?: boolean
}
export type BoxArgs = [number, number, number, number, number, number, T.Material]
export interface VillageKit {
  scene: T.Scene
  box: (...args: [...BoxArgs, T.Object3D?]) => T.Mesh
  mesh: (geometry: T.BufferGeometry, material: T.Material, parent?: T.Object3D) => T.Mesh
  flat: (color: T.ColorRepresentation) => T.MeshStandardMaterial
  mat: (color: string, kind: string, repeat?: number) => T.MeshStandardMaterial
  sign: (
    label: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    g: T.Group,
    bg?: string,
    fg?: string,
  ) => void
  patch: (x: number, z: number, w: number, d: number, r: number, m: T.Material) => T.Mesh
  concrete: T.MeshStandardMaterial
  metal: T.MeshStandardMaterial
  dirt: T.MeshStandardMaterial
  bank: T.Group
  buildings: Footprint[]
  obstacles: Footprint[]
}
