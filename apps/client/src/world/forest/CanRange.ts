import { readProgress, writeProgress } from '../../stores/profile'
import { shotgunAudio, type ShotgunCue } from '../../systems/ShotgunAudio'
import { createStag } from '../../entities/Stag'
import { doubleBarrel } from '../../entities/DoubleBarrel'
import * as T from 'three'

function sound() {
  let context: AudioContext | undefined
  const mechanical = shotgunAudio()
  function click(cue: ShotgunCue, pan = 0) {
    if (context) mechanical.play(context, cue, pan)
  }
  let report: AudioBuffer | undefined
  function play(hit: boolean, remote?: { ctx: AudioContext; output: AudioNode }) {
    if (typeof AudioContext === 'undefined') return
    context ??= remote?.ctx ?? new AudioContext()
    const ctx = remote?.ctx ?? context
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    void mechanical.decode(ctx)
    if (!report) {
      report = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.85), ctx.sampleRate)
      for (let channel = 0; channel < 2; channel++) {
        const data = report.getChannelData(channel)
        let low = 0,
          mid = 0
        for (let i = 0; i < data.length; i++) {
          const t = i / ctx.sampleRate,
            noise = 2 * Math.random() - 1
          low += 0.032 * (noise - low)
          mid += 0.27 * (noise - mid)
          const attack = noise * 1.65 * Math.exp(-t * 142) + mid * 1.34 * Math.exp(-t * 29)
          const thump =
            Math.sin(6.283 * (53 * t + 2.7 * (1 - Math.exp(-t * 48)))) * 0.69 * Math.exp(-t * 18)
          data[i] =
            0.82 *
            Math.tanh(
              attack * 1.45 +
                thump +
                low * 2.4 * Math.exp(-t * 5.2) +
                mid * 0.84 * Math.exp(-t * 13),
            )
        }
        // Reflections decay at different rates on each side of the clearing.
        for (const [delay, gain] of [
          [0.087, 0.26],
          [0.171, 0.17],
          [0.319, 0.093],
          [0.52, 0.045],
        ]) {
          const offset = Math.floor(ctx.sampleRate * (delay + channel * 0.008))
          for (let i = data.length - 1; i >= offset; i--) data[i] += gain * data[i - offset]
        }
      }
    }
    const source = ctx.createBufferSource()
    source.buffer = report
    source.playbackRate.value = 0.965 + Math.random() * 0.07
    source.connect(remote?.output ?? ctx.destination)
    source.start()
    if (hit)
      for (const hz of [1280, 2120, 3540]) {
        const tone = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = ctx.currentTime + 0.072
        tone.frequency.value = hz
        gain.gain.setValueAtTime(0.072, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.31)
        tone.connect(gain).connect(ctx.destination)
        tone.start(t)
        tone.stop(t + 0.32)
      }
  }
  return { play, click }
}

export function createRange(
  scene: T.Scene,
  x: number,
  z: number,
  clear?: (x: number, z: number) => boolean,
) {
  const clearing = new T.Group()
  clearing.name = 'Тир'
  clearing.position.set(x, 0, z)
  scene.add(clearing)
  const wood = 0x875137
  function part(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: number,
    a: number,
    b: number,
    c: number,
  ) {
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color }))
    mesh.position.set(a, b, c)
    parent.add(mesh)
    return mesh
  }
  function box(
    parent: T.Object3D,
    color: number,
    a: number,
    b: number,
    c: number,
    w: number,
    h: number,
    d: number,
  ) {
    return part(parent, new T.BoxGeometry(w, h, d), color, a, b, c)
  }
  const sign = document.createElement('canvas')
  sign.width = 512
  sign.height = 160
  const ctx = sign.getContext('2d')!
  ctx.fillStyle = '#153530'
  ctx.fillRect(0, 0, 512, 160)
  ctx.fillStyle = '#ffe29a'
  ctx.font = 'bold 92px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('ТИР', 256, 110)
  const map = new T.CanvasTexture(sign)
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Mesh(new T.PlaneGeometry(1.7, 0.53), new T.MeshBasicMaterial({ map }))
  map.anisotropy = 4
  label.position.set(-1.35 + 0.075 * Math.sin(0.91), 1.66, 0.35 + 0.075 * Math.cos(0.91))
  label.rotation.y = 0.91
  box(clearing, wood, -1.35, 1.66, 0.35, 1.75, 0.58, 0.13).rotation.y = 0.91
  clearing.add(label)
  box(clearing, wood, -1.35, 0.97, 0.35, 0.1, 1.94, 0.1)
  const tableX = x + 1.23,
    tableZ = z - 0.85
  for (const a of [-0.69, 0.69])
    for (const b of [-0.26, 0.26])
      box(clearing, wood, 1.23 + a, 0.66, -0.85 + b, 0.095, 0.99, 0.095)
  for (let i = -1; i <= 1; i++)
    box(clearing, i === 0 ? 0x9d6943 : wood, 1.23, 1.17, -0.85 + i * 0.242, 1.8, 0.095, 0.235)
  box(clearing, 0x444c39, 1.23, 1.227, -0.85, 1.33, 0.019, 0.46)
  for (let i = 0; i < 5; i++) {
    part(
      clearing,
      new T.CylinderGeometry(0.021, 0.021, 0.082, 12),
      0xc1291d,
      1.98,
      1.267,
      -1 + i * 0.074,
    )
    part(
      clearing,
      new T.CylinderGeometry(0.023, 0.023, 0.02, 12),
      0xd6ac53,
      1.98,
      1.312,
      -1 + i * 0.074,
    )
  }
  for (const s of [-1, 1]) {
    box(clearing, wood, s * 2.35, 1.37, -7.65, 0.18, 2.7, 0.22)
    box(clearing, 0xee5324, s * 2.35, 2.53, -7.5, 0.18, 0.28, 0.1)
  }
  for (let i = 0; i < 9; i++)
    box(clearing, i % 2 ? 0x684834 : 0x73523a, 0, 0.49 + i * 0.25, -7.78, 4.92, 0.244, 0.09)
  box(clearing, 0xe5f2ff, 0, 2.68, -7.75, 5.04, 0.15, 0.4)
  const cans = Array.from({ length: 7 }, (_, i) => {
    const col = (i - 3) * 0.61
    const y = i % 2 ? 1.95 : 1.15
    box(clearing, wood, col, y - 0.26, -7.33, 0.58, 0.13, 0.7)
    const group = new T.Group()
    clearing.add(group)
    const body = part(
      group,
      new T.CylinderGeometry(0.13, 0.13, 0.37, 24),
      [0xe42a20, 0xffb400, 0x1e8fff][i % 3],
      0,
      0,
      0,
    )
    for (const height of [-0.18, 0.18])
      part(group, new T.CylinderGeometry(0.136, 0.136, 0.024, 24), 0xc9d2db, 0, height, 0)
    part(group, new T.CylinderGeometry(0.132, 0.132, 0.068, 24), 0xfff4dd, 0, 0, 0)
    return { body, group, home: new T.Vector3(col, y, -7.13), age: -1 }
  })
  const { play, click } = sound()
  const gun = doubleBarrel(scene, click)
  gun.world.name = 'Ружьё на поляне'
  const ray = new T.Raycaster()
  const deer = createStag(scene)
  let mode: 'table' | 'hands' | 'pocket' | 'snow' = 'table'
  let notice = 0,
    refresh = 0
  let earned = false

  try {
    earned = readProgress(true) === '1'
  } catch {
    /* Storage may be disabled. */
  }
  let hits = 0,
    shots = 0,
    cooldown = 0
  function reset() {
    gun.reset()
    mode = 'table'
    clearing.visible = false
    gun.world.visible = false
    gun.world.position.set(tableX + 0.14, 1.292, tableZ)
    deer.reset()
    cooldown = notice = 0
    restock()
  }
  function restock() {
    hits = shots = refresh = 0
    for (const can of cans) {
      can.group.visible = true
      can.group.rotation.set(0, 0, 0)
      can.group.position.copy(can.home)
      can.age = -1
    }
  }
  reset()
  function canTake(p: T.Vector3) {
    return (
      (mode === 'table' || mode === 'snow') &&
      Math.hypot(p.x - gun.world.position.x, p.z - gun.world.position.z) < 2.05
    )
  }
  function take() {
    mode = 'hands'
    gun.world.visible = false
  }
  function pocket() {
    if (mode === 'hands') {
      mode = 'pocket'
      gun.hide()
    } else if (mode === 'pocket') take()
  }
  function drop(p: T.Vector3, height: number) {
    if (mode !== 'hands' && mode !== 'pocket') return
    mode = 'snow'
    gun.hide()
    gun.world.position.set(p.x, height + 0.065, p.z)
    gun.world.visible = true
  }
  function killStag() {
    deer.fall()

    notice = 5
    earned = true
    try {
      writeProgress('1', true)
    } catch {
      /* Keep the award in memory. */
    }
  }
  function fire(
    camera: T.PerspectiveCamera,
    blocked: (ray: T.Raycaster, distance: number) => boolean,
    onKill: (point: T.Vector3, direction: T.Vector3) => void,
  ) {
    if (mode !== 'hands' || !gun.visible || gun.reloading || cooldown > 0) return
    if (!gun.ammo) {
      click('dry')
      cooldown = 0.25
      return
    }
    cooldown = 0.48
    camera.updateMatrixWorld()
    clearing.updateMatrixWorld(true)
    deer.root.updateMatrixWorld(true)
    ray.setFromCamera(new T.Vector2(), camera)
    const targets: T.Object3D[] = clearing.visible
      ? cans.filter((c) => c.age < 0).map((c) => c.body)
      : []
    if (deer.alive) targets.push(deer.root)
    const first = ray.intersectObjects(targets, true)[0]
    const target = blocked(ray, first?.distance ?? Infinity) ? null : first?.object
    const hit = cans.find((can) => can.body === target)
    if (hit) {
      hit.age = 0
      hits++
      if (hits === cans.length) refresh = 4
    } else if (target) {
      killStag()
      onKill(first.point, ray.ray.direction)
    }
    if (camera.position.distanceTo(clearing.position) < 12) shots++
    gun.shoot()
    play(Boolean(hit))
  }
  function tick(camera: T.PerspectiveCamera, dt: number) {
    cooldown = Math.max(0, cooldown - dt)
    notice = Math.max(0, notice - dt)
    if (refresh > 0 && (refresh -= dt) <= 0) restock()
    deer.update(dt, camera.position, clear)
    if (mode === 'hands') gun.update(camera, dt)
    for (const can of cans) {
      if (can.age < 0 || !can.group.visible) continue
      const t = (can.age += dt)
      can.group.position.set(
        can.home.x + 0.72 * t,
        can.home.y + 2.6 * t - 4.9 * t * t,
        can.home.z + 1.4 * t,
      )
      can.group.rotation.x = t * 10
      can.group.rotation.z = t * 4
      if (can.group.position.y < 0.34) can.group.visible = false
    }
    return (
      (hits === cans.length ? 'Все сбиты!' : 'Банки ' + hits + ' / ' + cans.length) +
      ' · Выстрелов ' +
      shots
    )
  }
  return {
    remoteShot(ctx: AudioContext, output: AudioNode) {
      play(false, { ctx, output })
    },
    reset,
    fire,
    tick,
    reload() {
      if (mode === 'hands') gun.reload()
    },
    aim: gun.aim,
    observe: deer.observe,
    scare: deer.scare,
    fallen: deer.fall,
    summon: deer.summon,
    get stag() {
      return deer.alive ? deer.root : null
    },
    killStag,
    get summoned() {
      return deer.summoned
    },
    get ammo() {
      return gun.ammo
    },
    get reloading() {
      return gun.reloading
    },
    updateVisibility(p: T.Vector3) {
      // The spruce screen hides the approach. Cull only beyond the fog.
      clearing.visible = p.distanceToSquared(clearing.position) < 50 ** 2
      if (mode === 'table') gun.world.visible = clearing.visible
    },
    get mode() {
      return mode
    },
    get achievement() {
      return earned
    },
    get celebrating() {
      return notice > 0
    },
    take,
    drop,
    pocket,
    canTake,
    blocked: (a: number, b: number, r: number) =>
      (Math.abs(a - x) < 2.55 + r && Math.abs(b - z + 7.5) < 0.5 + r) ||
      (Math.abs(a - tableX) < 0.9 + r && Math.abs(b - tableZ) < 0.36 + r),
    close: (p: T.Vector3) => p.distanceTo(clearing.position) < 10,
  }
}
