import * as T from 'three'

// Test in the bike's local axes, including the skis and the rear track.
export function touchesBike(bike: T.Group, animal: T.Object3D, radius: number) {
  const dx = animal.position.x - bike.position.x,
    dz = animal.position.z - bike.position.z
  const sin = Math.sin(bike.rotation.y),
    cos = Math.cos(bike.rotation.y)
  const along = sin * dx + cos * dz
  return (
    animal.position.y - bike.position.y < 1.15 &&
    Math.abs(cos * dx - sin * dz) < 0.4 + radius &&
    along > -1.62 - radius &&
    along < 1.1 + radius
  )
}

export function vehicleStains(bike: T.Group) {
  const material = new T.MeshStandardMaterial({ color: 0x991322, roughness: 0.48 })
  const geometry = new T.IcosahedronGeometry(1, 1)
  const spots = new T.Group()
  spots.name = 'Брызги на мотособаке'
  bike.add(spots)
  for (let i = 0; i < 32; i++) {
    const dot = new T.Mesh(geometry, material)
    const r = 0.003 + Math.random() ** 2 * 0.012
    if (i < 16) {
      dot.position.set((Math.random() - 0.5) * 0.198, 1.1 + (Math.random() - 0.5) * 0.09, -0.793)
      dot.scale.set(r, r * 1.35, 0.005)
    } else {
      dot.position.set((i % 2 ? 1 : -1) * (0.14 + Math.random() * 0.22), 1.107, -0.835)
      dot.scale.set(r, 0.006, r * 1.4)
    }
    spots.add(dot)
  }
  spots.visible = false
  const marks: T.Mesh[] = []
  function hit(animal?: T.Object3D) {
    spots.visible = true
    if (!animal) return
    // Attach to the torso so the marks follow the fall without tinting shared materials.
    let volume = 0
    let torso: T.Mesh | undefined
    animal.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      obj.geometry.computeBoundingBox()
      const size = obj.geometry.boundingBox.getSize(new T.Vector3()).multiply(obj.scale)
      const v = size.x * size.y * size.z
      if (v > volume) {
        volume = v
        torso = obj
      }
    })
    if (!torso) return
    const bounds = torso.geometry.boundingBox
    if (!bounds) return
    const center = bounds.getCenter(new T.Vector3()),
      size = bounds.getSize(new T.Vector3())
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const dot = new T.Mesh(geometry, material)
        dot.position
          .set((Math.random() - 0.5) * 0.46, (Math.random() - 0.5) * 0.42, side * 0.44)
          .multiply(size)
          .add(center)
        dot.scale
          .set(0.08 + Math.random() * 0.12, 0.09 + Math.random() * 0.12, 0.096)
          .multiply(size)
        torso.add(dot)
        marks.push(dot)
      }
    }
  }
  return {
    hit,
    reset() {
      spots.visible = false
      for (const m of marks) m.removeFromParent()
      marks.length = 0
    },
  }
}
