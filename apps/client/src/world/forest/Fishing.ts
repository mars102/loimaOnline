import { species, type Fish } from '../../systems/Hunt'
import * as T from 'three'

function part(
  parent: T.Group,
  geometry: T.BufferGeometry,
  color: number,
  x: number,
  y: number,
  z: number,
) {
  const item = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, roughness: 0.56, side: T.DoubleSide }),
  )
  item.position.set(x, y, z)
  parent.add(item)
  return item
}

function model(kind: Fish) {
  const fish = new T.Group()
  fish.name = kind
  const pike = kind === 'Щука',
    bream = kind === 'Лещ',
    perch = kind === 'Окунь'
  fish.scale.set(
    bream ? 1.64 : pike ? 0.96 : 1.13,
    pike ? 1.72 : bream ? 1.19 : perch ? 1.3 : 0.89,
    bream ? 0.87 : 1.08,
  )
  const finColor = pike ? 0xa78a45 : bream ? 0x504539 : 0xe36523
  // Longitudinal rings from mouth to tail. The back is deeper than the belly.
  const points: number[] = [],
    tints: number[] = [],
    faces: number[] = []
  const rings = [
    0.006, 0.03, 0.046, 0.057, 0.063, 0.065, 0.063, 0.059, 0.052, 0.044, 0.034, 0.024, 0.016, 0.013,
  ]
  const color = new T.Color()
  rings.forEach((radius, i) => {
    for (let j = 0; j < 20; j++) {
      const a = (j * Math.PI) / 10,
        x = Math.cos(a),
        z = Math.sin(a)
      points.push(radius * x * (x < 0 ? 1.18 : 0.85), -i * 0.025, z * radius * 0.58)
      const stripe = perch && i >= 3 && i <= 11 && i % 2 === 1 && x < 0.3 + 0.16 * Math.cos(i)
      const flank = pike
        ? (i * 3 + j * 5) % 7 === 0
          ? 0xd4cd82
          : 0x667542
        : bream
          ? 0xbf9456
          : perch
            ? 0x96a35b
            : 0xc2d6d7
      color.setHex(x > 0.6 ? 0xffefc6 : x < -0.68 ? 0x344c35 : stripe ? 0x314635 : flank)
      tints.push(color.r, color.g, color.b)
      if (i) {
        const k = i * 20 + j,
          n = i * 20 + ((j + 1) % 20)
        faces.push(k - 20, n - 20, k, k, n - 20, n)
      }
    }
  })
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  body.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  body.setIndex(faces)
  body.computeVertexNormals()
  const skin = part(fish, body, 0xffffff, 0, 0, 0)
  skin.material.vertexColors = true
  function fin(parent: T.Group, c: number, path: number[][]) {
    const shape = new T.Shape(path.map(([x, y]) => new T.Vector2(x, y)))
    return part(parent, new T.ShapeGeometry(shape), c, 0, 0, 0)
  }
  const tail = new T.Group()
  tail.name = 'Хвост'
  fish.add(tail)
  tail.position.y = -0.32
  fin(tail, finColor, [
    [-0.013, 0],
    [-0.061, -0.085],
    [-0.008, -0.064],
    [0.052, -0.083],
    [0.012, 0],
  ])
  const spikes = [[-0.05, -0.074]]
  for (let i = 0; i < 8; i++)
    spikes.push([-0.123 + i * 0.004, -0.091 - i * 0.016], [-0.098 + i * 0.004, -0.097 - i * 0.016])
  if (perch) fin(fish, 0x697341, [...spikes, [-0.04, -0.23]])
  else {
    const base = pike ? -0.215 : -0.105
    fin(fish, bream ? 0x423e31 : 0x536353, [
      [-0.038, base],
      [-0.103, base - 0.043],
      [-0.022, base - 0.087],
    ])
  }
  if (pike)
    part(fish, new T.SphereGeometry(1, 10, 7), 0x7d8956, 0.006, -0.008, 0).scale.set(
      0.018,
      0.04,
      0.019,
    )
  fin(fish, finColor, [
    [0.04, -0.175],
    [0.079, -0.235],
    [0.028, -0.228],
  ])
  for (const s of [-1, 1]) {
    const eye = part(fish, new T.SphereGeometry(0.012, 12, 8), 0xffb637, -0.012, -0.049, s * 0.025)
    eye.scale.z = 0.55
    part(fish, new T.SphereGeometry(0.007, 10, 6), 0x111515, -0.012, -0.049, s * 0.031)
    const finSide = fin(fish, finColor, [
      [0.008, -0.092],
      [0.038, -0.163],
      [0.01, -0.151],
    ])
    finSide.position.z = s * 0.035
    finSide.rotation.y = -s * 0.55
  }
  return { fish, tail }
}

export function fishing(root: T.Group, weak: number[][], crack: () => void) {
  const auger = new T.Group(),
    rod = new T.Group(),
    hand = new T.Group()
  auger.name = 'Ледобур'
  rod.name = 'Зимняя удочка'
  const models = species.map((kind) => model(kind))
  for (const entry of models) {
    entry.fish.visible = false
    root.add(entry.fish)
  }
  let { fish, tail } = models[0]
  root.add(auger, rod, hand)
  const pile: {
    kind: Fish
    group: T.Group
    tail: T.Object3D
    start: T.Vector3
    end: T.Vector3
    age: number
    phase: number
  }[] = []
  let yawAtCatch = 0
  const steel = 0x218fa6,
    black = 0x222228,
    orange = 0xfc6021
  function bar(group: T.Group, c: number, a: number[], b: number[], r: number) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const m = part(group, new T.CylinderGeometry(r, r, from.distanceTo(to), 10), c, 0, 0, 0)
    m.position.lerpVectors(from, to, 0.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
    return m
  }
  bar(auger, steel, [0, 0, 0], [0, 1.12, 0], 0.023)
  bar(auger, steel, [0, 1.12, 0], [0.23, 1.19, 0], 0.019)
  bar(auger, black, [0.23, 1.18, 0], [0.23, 1.38, 0], 0.034)
  bar(auger, steel, [0.23, 1.38, 0], [-0.16, 1.46, 0], 0.02)
  bar(auger, orange, [-0.16, 1.46, 0], [-0.16, 1.62, 0], 0.033)
  const spiral: number[] = [],
    index: number[] = []
  for (let i = 0; i <= 120; i++) {
    const a = (i * Math.PI) / 12
    for (const r of [0.02, 0.129]) spiral.push(r * Math.cos(a), 0.04 + i * 0.0057, r * Math.sin(a))
    const j = i * 2
    if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  const blade = new T.BufferGeometry()
  blade.setAttribute('position', new T.Float32BufferAttribute(spiral, 3))
  blade.setIndex(index)
  blade.computeVertexNormals()
  part(auger, blade, steel, 0, 0, 0)
  bar(rod, 0xae763f, [0, 0, 0.1], [0, 0, -0.13], 0.029)
  bar(rod, black, [0, 0, -0.13], [0, 0, -0.53], 0.009)
  bar(rod, orange, [-0.032, -0.032, -0.146], [0.032, -0.032, -0.146], 0.068)
  bar(rod, black, [-0.037, -0.032, -0.146], [0.037, -0.032, -0.146], 0.045)
  const spring = Array.from({ length: 10 }, (_, i) =>
    bar(rod, i < 6 ? 0xffec72 : orange, [0, 0, 0], [0, 0, -0.022], 0.006),
  )
  const tip = part(rod, new T.TorusGeometry(0.012, 0.005, 6, 12), orange, 0, 0, 0)
  tip.name = 'Кивок'
  tip.material.emissive.setHex(0xb72d00)
  const cord = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({ color: 0xe9f9ff, transparent: true, opacity: 0.78 }),
  )
  cord.frustumCulled = false
  root.add(cord)
  const palm = part(hand, new T.SphereGeometry(1, 12, 8), black, 0.035, 0, 0)
  palm.scale.set(0.046, 0.052, 0.078)
  for (let i = 0; i < 4; i++)
    bar(
      hand,
      0x363738,
      [-0.024, -0.027, 0.049 - i * 0.031],
      [-0.024, 0.027, 0.049 - i * 0.031],
      0.016,
    )
  bar(hand, 0x414937, [0.06, 0, 0.04], [0.18, -0.16, 0.27], 0.075)
  const holes: T.Group[] = []
  function drill(x: number, z: number) {
    const hole = new T.Group()
    hole.name = 'Рыболовная лунка'
    hole.position.set(x, 0.014, z)
    root.add(hole)
    part(hole, new T.CircleGeometry(0.15, 32), 0x071923, 0, 0, 0).rotation.x = -Math.PI / 2
    part(hole, new T.TorusGeometry(0.16, 0.024, 6, 26), 0xcde6ef, 0, 0, 0).rotation.x = Math.PI / 2
    holes.push(hole)
  }
  type Mode = 'empty' | 'auger' | 'drilling' | 'done' | 'rod' | 'waiting' | 'catch'
  let mode: Mode = 'empty',
    timer = 0,
    biteAt = 0
  const center = new T.Vector3(),
    lineStart = new T.Vector3(),
    landing = new T.Vector3()
  function toss() {
    const group = new T.Group()
    group.name = 'Рыба на льду'
    const copy = fish.clone()
    copy.visible = true
    copy.rotation.set(Math.PI / 2, 0, 0)
    copy.position.set(0, 0, 0.19 * copy.scale.y)
    group.add(copy)
    root.add(group)
    const side = pile.length % 2 ? -1 : 1
    const a = yawAtCatch + side * (Math.random() * 0.4 - 0.2)
    const end = center.clone()
    const offset = 0.57 + Math.random() * 0.36
    end.x += Math.cos(a) * side * offset
    end.z -= Math.sin(a) * side * offset
    if (
      Math.hypot(end.x, end.z) > 17.9 ||
      weak.some(([x, z]) => Math.hypot(end.x - x, end.z - z) < 2.2)
    ) {
      end
        .copy(center)
        .setY(0)
        .setLength(Math.max(0, Math.hypot(center.x, center.z) - 0.8))
    }
    end.y = 0.067
    group.position.copy(fish.position)
    pile.push({
      kind: fish.name as Fish,
      group,
      tail: copy.getObjectByName('Хвост')!,
      start: fish.position.clone(),
      end,
      age: 0,
      phase: Math.random() * 6,
    })
    mode = 'rod'
    fish.visible = cord.visible = false
  }
  function bounce(dt: number) {
    for (const item of pile) {
      if (item.age >= 16) continue
      item.age += dt
      const { group, start, end, phase } = item,
        t = item.age
      const u = Math.min(1, t / 0.48)
      group.position.lerpVectors(start, end, u)
      const energy = Math.max(0, 1 - t / 16)
      const kick = Math.max(0, Math.sin((t - 0.48) * (9 + phase * 0.6))) * energy * u
      group.position.y += 1.24 * u * (1 - u) + 0.16 * kick
      group.rotation.set(0.21 * kick, phase + 0.35 * kick, 1.57 * (1 - u) + 0.7 * kick)
      item.tail.rotation.x = 0.93 * Math.sin(24 * t + phase) * energy
    }
  }
  function release() {
    if (mode === 'catch') {
      if (timer >= 0.69) toss()
      return
    }
    drop(mode === 'done')
  }
  function drop(nearHole = false) {
    if (mode === 'empty') return
    if (mode === 'auger' || mode === 'drilling' || mode === 'done') {
      if (nearHole) auger.position.set(center.x, 0.02, center.z + 0.84)
      else auger.position.set(12.4, 0.02, 0.94)
      auger.rotation.set(0, 0, 0)
    } else {
      rod.position.set(13.45, 0.11, 0.5)
      rod.rotation.set(0, 0, 0)
    }
    for (const segment of spring) segment.rotation.x = 0
    spring.forEach((segment, i) => segment.position.set(0, 0, -0.54 - i * 0.021))
    tip.position.set(0, 0, -0.74)
    mode = 'empty'
    timer = 0
    hand.visible = fish.visible = cord.visible = false
  }
  function reset() {
    for (const item of pile) root.remove(item.group)
    pile.length = 0
    for (const hole of holes) {
      root.remove(hole)
      for (const child of hole.children)
        if (child instanceof T.Mesh) {
          child.geometry.dispose()
          child.material.dispose()
        }
    }
    holes.length = 0
    mode = 'rod'
    drop()
    mode = 'auger'
    drop()
    auger.position.set(13, 0, 0)
  }
  reset()
  function pose(camera: T.PerspectiveCamera) {
    if (mode === 'empty') return
    const held = mode === 'rod' || mode === 'waiting' || mode === 'catch'
    hand.visible = held
    if (held) {
      rod.quaternion.copy(camera.quaternion)
      rod.position
        .set(0.13, -0.116, -0.33)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
        .sub(root.position)
      rod.rotateY(mode === 'catch' ? 0.39 : 0.29)
      rod.rotateX(0.14 + (mode === 'catch' ? 0.21 : 0))
      hand.position.copy(rod.position)
      hand.quaternion.copy(rod.quaternion)
    } else if (mode === 'auger' || mode === 'done') {
      auger.position
        .set(0.32, -1.25, -0.61)
        .applyAxisAngle(new T.Vector3(0, 1, 0), camera.rotation.y)
        .add(camera.position)
        .sub(root.position)
      auger.rotation.y = camera.rotation.y
    }
    const bite = mode === 'waiting' && timer >= biteAt
    const bend = bite
      ? 0.78 + 0.39 * Math.sin(timer * 20)
      : mode === 'waiting'
        ? 0.21 + 0.05 * Math.sin(timer * 5)
        : 0.035
    let y = 0,
      z = -0.53
    spring.forEach((seg, i) => {
      const angle = (-bend * (i + 1)) / 10
      seg.rotation.x = angle
      const dy = 0.021 * Math.sin(angle),
        dz = -0.021 * Math.cos(angle)
      seg.position.set(0, y + dy / 2, z + dz / 2)
      y += dy
      z += dz
    })
    tip.position.set(0, y, z)
    cord.visible = mode === 'waiting' || mode === 'catch'
    fish.visible = mode === 'catch'
    if (!cord.visible) return
    lineStart.copy(tip.position).applyQuaternion(rod.quaternion).add(rod.position)
    landing.copy(center)
    landing.y = 0.02
    if (fish.visible) {
      landing.lerp(lineStart, T.MathUtils.smoothstep(timer, 0, 0.69) * 0.87)
      fish.position.copy(landing)
      fish.rotation.set(
        -0.42 + 0.16 * Math.sin(timer * 19),
        camera.rotation.y + 0.34 * Math.sin(timer * 6),
        0.24 * Math.sin(timer * 10),
        'YXZ',
      )
      tail.rotation.x = 0.6 * Math.sin(timer * 24)
    }
    const points = cord.geometry.attributes.position
    points.setXYZ(0, lineStart.x, lineStart.y, lineStart.z)
    points.setXYZ(1, landing.x, landing.y, landing.z)
    points.needsUpdate = true
  }
  return {
    pose,
    release,
    bounce,
    drop,
    reset,
    get held() {
      if (mode === 'catch') return timer < 0.69 ? 'Вываживание' : 'Улов'
      return mode === 'empty' ? '' : mode === 'rod' || mode === 'waiting' ? 'Удочка' : 'Бур'
    },
    step(x: number, z: number, yaw: number, dt: number, action: boolean) {
      timer += dt
      const distance = (v: T.Vector3) => Math.hypot(x - v.x, z - v.z)
      if (mode === 'empty') {
        const index = pile.findIndex((item) => item.age >= 0.48 && distance(item.end) < 2.4)
        if (index !== -1) {
          const item = pile[index]
          if (!action) return { label: 'E · Подобрать', hint: item.kind + ' на льду' }
          root.remove(item.group)
          pile.splice(index, 1)
          return { fish: item.kind, busy: true }
        }
        const aug = distance(auger.position),
          stick = distance(rod.position)
        if (Math.min(aug, stick) > 2.6) return {}
        const takeRod = holes.length > 0 && stick <= 2.6 && (aug > 1 || stick <= aug)
        if (!action)
          return { label: takeRod ? 'E · Взять удочку' : 'E · Взять бур', hint: 'Зимняя рыбалка' }
        mode = takeRod ? 'rod' : 'auger'
        action = false
      }
      if (mode === 'auger') {
        center.set(x - Math.sin(yaw) * 1.25, 0, z - Math.cos(yaw) * 1.25)
        if (
          Math.hypot(center.x, center.z) > 17.6 ||
          weak.some(([u, v]) => Math.hypot(center.x - u, center.z - v) < 2.65)
        )
          return { hint: 'Встань на прочный лёд и повернись к озеру', busy: true }
        if (holes.some((h) => h.position.distanceTo(center) < 0.55))
          return { hint: 'Здесь уже есть лунка · Отойди на шаг', busy: true }
        if (action) {
          mode = 'drilling'
          timer = 0
          crack()
        } else return { label: 'E · Бурить', hint: 'Лунка появится перед тобой' }
      }
      if (mode === 'drilling') {
        if (distance(center) > 2.35) {
          mode = 'auger'
          return { busy: true, hint: 'Бурение прервано' }
        }
        auger.position.copy(center)
        auger.position.y = -0.56 * Math.min(1, timer / 1.6)
        auger.rotation.y = timer * 14
        if (timer < 1.6) return { busy: true, hint: 'Бурим лунку…', focus: center }
        drill(center.x, center.z)
        mode = 'done'
        action = false
      }
      if (mode === 'done') {
        if (!action) return { label: 'E · Положить бур', hint: 'Лунка готова · Удочка у берега' }
        drop(true)
        return { busy: true, hint: 'Бур у лунки · Удочка на восточном берегу' }
      }
      if (mode === 'rod') {
        let hole: T.Group | undefined
        for (const candidate of holes)
          if (distance(candidate.position) < (hole ? distance(hole.position) : 2.6))
            hole = candidate
        if (!hole) return { busy: true, hint: 'Подойди к лунке' }
        if (!action) return { label: 'E · Закинуть', hint: 'Опусти мормышку в лунку' }
        center.copy(hole.position)
        timer = 0
        biteAt = 2 + Math.random() * 3
        mode = 'waiting'
        action = false
      }
      if (mode === 'waiting') {
        if (distance(center) > 2.9) {
          mode = 'rod'
          return { miss: true }
        }
        const bite = timer >= biteAt
        if (timer > biteAt + 1.65 || (action && !bite)) {
          mode = 'rod'
          return { miss: true }
        }
        if (action) {
          ;({ fish, tail } = models[Math.floor(Math.random() * models.length)])
          yawAtCatch = yaw
          mode = 'catch'
          timer = 0
          return { busy: true, hint: 'Вытягиваешь…', focus: center }
        }
        return {
          label: bite ? 'E · Подсечь!' : 'E · Вымотать',
          hint: bite ? 'Кивок согнулся!' : 'Следи за кивком',
          focus: center,
        }
      }
      if (mode === 'catch') {
        if (timer < 0.69) return { busy: true, hint: 'Вытягиваешь…', focus: center }
        if (!action)
          return { label: 'E · В рюкзак', hint: fish.name + ' · G — бросить на лёд', focus: center }
        mode = 'rod'
        return { fish: fish.name as Fish }
      }
      return { busy: true }
    },
  }
}
