import { walkingHeight } from '../world/village/terrain'
import { hiker } from './Hiker'
import * as T from 'three'
import { model, winterPerson } from './WinterPerson'
import type { Garment } from '../systems/Hunt'

function simplePlayer(scene: T.Group) {
  const { body, arm, left, legs } = winterPerson(scene, 'Игрок', 0, 0x24635e, 0xe29b37)
  body.visible = false
  const trim = model(body)
  trim.add(0xffc04b, 0, 1.82, -0.015, 0.057, 0.058, 0.056)
  const hood = model(body)
  hood.add(0x173b40, 0, 1.29, -0.123, 0.207, 0.166, 0.121)
  trim.add(0xe49e39, 0, 1.395, 0, 0.224, 0.057, 0.189)
  trim.finish()
  hood.finish()
  const coat = model(body)
  const fur = 0x99512c,
    cream = 0xffebc3
  coat.add(fur, 0, 1.04, 0, 0.31, 0.454, 0.256)
  coat.add(fur, 0, 0.738, 0, 0.33, 0.298, 0.257)
  coat.add(cream, 0, 1.384, 0, 0.286, 0.12, 0.246)
  coat.add(cream, 0, 0.566, 0, 0.291, 0.065, 0.222)
  coat.add(0x4c3021, 0, 0.925, 0, 0.307, 0.045, 0.265)
  coat.finish()
  const sleeves = [left, arm].map((joint, i) => {
    const side = i ? 1 : -1
    const glove = model(joint)
    glove.add(0xc43232, side * 0.084, -0.512, 0.05, 0.083, 0.117, 0.099)
    glove.add(cream, side * 0.08, -0.425, 0.04, 0.084, 0.035, 0.1)
    glove.add(0xd03832, side * 0.062, -0.51, 0.138, 0.047, 0.061, 0.042)
    glove.finish()
    const sleeve = model(joint)
    sleeve.add(fur, side * 0.068, -0.19, 0, 0.116, 0.311, 0.126, side * 0.14)
    sleeve.add(cream, side * 0.097, -0.392, 0, 0.111, 0.063, 0.116)
    sleeve.finish()
    const sock = model(legs[i])
    sock.add(0xb22d2d, 0, -0.52, 0, 0.105, 0.112, 0.111)
    for (const y of [-0.56, -0.49]) sock.add(cream, 0, y, 0, 0.108, 0.022, 0.113)
    sock.finish()
    return { glove, sleeve, sock }
  })
  function dress(worn: Set<Garment>) {
    coat.node.visible = worn.has('Шуба')
    hood.node.visible = !coat.node.visible
    for (const { glove, sleeve, sock } of sleeves) {
      sleeve.node.visible = coat.node.visible
      glove.node.visible = worn.has('Варежки')
      sock.node.visible = worn.has('Носки')
    }
  }
  body.visible = true
  function animate(walk: number, motion: number) {
    const step = Math.sin(walk) * motion
    legs[0].rotation.x = step * 0.44
    legs[1].rotation.x = -step * 0.44
    left.rotation.x = -step * 0.35
    arm.rotation.x = step * 0.35
  }
  return { dress, animate, shadow: undefined }
}
export function createPlayer(
  scene: T.Scene,
  valid: (x: number, z: number) => boolean,
  software: boolean,
  refresh: () => void,
) {
  const body = new T.Group()
  body.name = 'Игрок'
  body.visible = false
  scene.add(body)
  const avatar = software ? simplePlayer(body) : hiker(body, refresh)
  let phase = 0,
    motion = 0,
    facing = 0,
    previous = false
  function move(dx: number, dz: number, dt: number) {
    const length = Math.hypot(dx, dz)
    if (length > 0.00001) {
      const target = Math.atan2(dx, dz)
      facing +=
        Math.atan2(Math.sin(target - facing), Math.cos(target - facing)) * Math.min(1, dt * 15)
      phase += length * (length > dt * 4 ? 2.8 : 3.85)
    }
    motion = T.MathUtils.damp(motion, Math.min(1, length / Math.max(0.0001, dt * 1.6)), 17, dt)
    avatar.animate(phase, motion, length > dt * 4)
    if (motion > 0.005) refresh()
  }
  const follow = new T.PerspectiveCamera()
  function view(camera: T.PerspectiveCamera, enabled: boolean) {
    body.visible = enabled
    if (!enabled) {
      previous = false
      return camera
    }
    const { x, y, z } = camera.position
    const yaw = camera.rotation.y
    const pitch = T.MathUtils.clamp(camera.rotation.x - 0.24, -1.1, 0.16)
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const offset = Math.min(0.18, camera.aspect * 0.21)
    const dx = sin + cos * offset,
      dz = cos - sin * offset
    let length = 0
    for (let d = 0.2; d <= 3.81; d += 0.2) {
      if (!valid(x + dx * d, z + dz * d)) break
      length = d
    }
    if (length < 1.2) {
      body.visible = false
      return camera
    }
    follow.projectionMatrix.copy(camera.projectionMatrix)
    follow.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    follow.fov = camera.fov
    follow.rotation.set(pitch, yaw, 0, 'YXZ')
    follow.position.set(x + dx * length, y - 0.55 - Math.tan(pitch) * length, z + dz * length)
    body.position.set(x, y - 1.69, z)
    if (avatar.shadow) avatar.shadow.position.y = walkingHeight(x, z) - body.position.y + 0.043

    if (!previous) facing = yaw + Math.PI
    previous = true
    body.rotation.y = facing
    return follow
  }
  return { body, view, move, dress: avatar.dress }
}
