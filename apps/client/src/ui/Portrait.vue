<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as T from 'three'
import { hiker } from '../entities/Hiker'
import { profile } from '../stores/profile'
const canvas = ref<InstanceType<typeof globalThis.HTMLCanvasElement>>()
let rotate = (delta: number) => {
  void delta
}
let cleanup = () => {}
let last = 0
function grab(e: InstanceType<typeof globalThis.PointerEvent>) {
  last = e.clientX
  canvas.value?.setPointerCapture(e.pointerId)
}
function drag(e: InstanceType<typeof globalThis.PointerEvent>) {
  if (!canvas.value?.hasPointerCapture(e.pointerId)) return
  rotate((e.clientX - last) * 0.025)
  last = e.clientX
}
onMounted(() => {
  const el = canvas.value!
  const gl =
    el.getContext('webgl2', { alpha: true, antialias: true }) ||
    el.getContext('webgl2', { alpha: true })
  if (!gl) {
    el.hidden = true
    return
  }
  const renderer = new T.WebGLRenderer({ canvas: el, context: gl, alpha: true })
  renderer.setSize(300, 360, false)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.88, 0.88, 1.056, -1.056, 0.1, 10)
  camera.position.set(0, 0.98, 4)
  const sun = new T.DirectionalLight(0xffefd7, 2.4)
  sun.position.set(3, 5, 4)
  scene.add(sun, new T.HemisphereLight(0xdcefff, 0x849f95, 2))
  const body = new T.Group()
  scene.add(body)
  const person = hiker(body, () => {}, false)
  person.dress(new Set())
  person.animate(0, 0, false)
  rotate = (delta) => {
    body.rotation.y += delta
    renderer.render(scene, camera)
  }
  rotate(-0.32)
  cleanup = () => {
    scene.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose()
    })
    renderer.dispose()
    renderer.forceContextLoss()
  }
})
onUnmounted(() => cleanup())
</script>
<template>
  <div class="portrait">
    <canvas
      ref="canvas"
      tabindex="0"
      aria-label="Повернуть персонажа перетаскиванием или стрелками"
      @keydown.left.prevent="rotate(-0.35)"
      @keydown.right.prevent="rotate(0.35)"
      @pointerdown="grab"
      @pointermove="drag"
    ></canvas>
    <b>{{ profile.nickname || profile.name || 'Гость' }}</b><small>↔ Повернуть</small>
  </div>
</template>
<style scoped>
.portrait {
  display: grid;
  justify-items: center;
  width: clamp(112px, 28vw, 164px);
  background: radial-gradient(ellipse, #74988b75, transparent 71%);
  overflow-wrap: anywhere;
  text-align: center;
  color: #fff;
}
canvas {
  width: 100%;
  aspect-ratio: 5/6;
  touch-action: none;
  cursor: grab;
  pointer-events: auto;
}
b {
  max-width: 100%;
  font-size: 15px;
  color: #dcf4a1;
}
small {
  font-size: 11px;
  color: #d4dfdc;
}
</style>
