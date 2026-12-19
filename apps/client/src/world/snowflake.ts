import * as T from 'three'

export function snowflake() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d')!
  const fade = ctx.createRadialGradient(16, 16, 2, 16, 16, 16)
  fade.addColorStop(0, 'white')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 32, 32)
  return new T.CanvasTexture(sprite)
}
