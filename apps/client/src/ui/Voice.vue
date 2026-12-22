<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { useSession } from '../stores/session'
import { outdoorAudio } from '../systems/MovementAudio'
import { voiceChannel, type VoiceFrame } from '../systems/Proximity'
import capture from '../systems/capture.js?url'
const props = defineProps<{
  busy: boolean
  broadcast?: string
  mic?: InstanceType<typeof globalThis.MediaStream>
}>()
const session = useSession()
const disabled = computed(() => props.busy || session.bag || session.shopping || session.insideShop)
const speaking = ref(false),
  waiting = ref(false),
  label = ref('')
let generation = 0,
  stream: InstanceType<typeof globalThis.MediaStream> | undefined,
  node: InstanceType<typeof globalThis.AudioWorkletNode> | undefined,
  loaded: Promise<void> | undefined
let timer = 0
const frames: Uint8Array[] = []
const clocks = new Map<string, number>()
const sources = new Set<InstanceType<typeof globalThis.AudioBufferSourceNode>>()
function show(text: string, ms: number) {
  label.value = text
  globalThis.clearTimeout(timer)
  timer = globalThis.setTimeout(() => (label.value = ''), ms)
}
function stop() {
  generation++
  stream?.getTracks().forEach((t) => t.stop())
  stream = undefined
  node?.port.close()
  node?.disconnect()
  node = undefined
  waiting.value = speaking.value = false
}
async function start() {
  if (
    disabled.value ||
    waiting.value ||
    speaking.value ||
    globalThis.document.querySelector('dialog[open]')
  )
    return
  const id = ++generation
  waiting.value = true
  try {
    const ctx = outdoorAudio()
    if (!ctx?.audioWorklet) throw Error()
    const mic = await globalThis.navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    })
    if (id !== generation) {
      mic.getTracks().forEach((t) => t.stop())
      return
    }
    stream = mic
    loaded ??= ctx.audioWorklet.addModule(capture)
    await loaded
    if (id !== generation) return
    node = new globalThis.AudioWorkletNode(ctx, 'loima-capture', { numberOfOutputs: 0 })
    node.port.onmessage = (e) => {
      if (id !== generation) return
      frames.push(e.data)
      if (frames.length > 6) frames.shift()
    }
    ctx.createMediaStreamSource(mic).connect(node)
    mic.getAudioTracks()[0].onended = stop
    waiting.value = false
    speaking.value = true
  } catch {
    if (id === generation) {
      loaded = undefined
      stop()
      show('Микрофон недоступен · Проверь разрешение', 3200)
    }
  }
}
function receive(list: VoiceFrame[]) {
  if (!list.length || disabled.value) return
  const ctx = outdoorAudio()
  if (!ctx || ctx.state !== 'running') return
  for (const f of list) {
    if (f.distance >= (f.speaker ? 3 : 18) || !f.audio) continue
    const raw = globalThis.atob(f.audio)
    const buf = ctx.createBuffer(1, raw.length, 8000),
      data = buf.getChannelData(0)
    for (let i = 0; i < raw.length; i++) {
      const x = (raw.charCodeAt(i) - 128) / 127
      data[i] = (Math.sign(x) * Math.expm1(Math.abs(x) * Math.log(256))) / 255
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = buf
    gain.gain.value = f.speaker
      ? (f.speaker === 'phone' ? 0.35 : 1) * Math.min(1, (3 - f.distance) / 2)
      : Math.min(1, (18 - f.distance) / 15)
    source.connect(gain).connect(ctx.destination)
    const time = Math.max(ctx.currentTime + 0.035, clocks.get(f.id) ?? 0)
    if (time > ctx.currentTime + 0.65) continue
    clocks.set(f.id, time + buf.duration)
    sources.add(source)
    source.onended = () => sources.delete(source)
    source.start(time)
    show(f.speaker ? f.name : 'Говорит · ' + f.name, 600)
  }
}
function reset() {
  stop()
  frames.length = 0
  clocks.clear()
  for (const s of sources) s.stop()
  sources.clear()
  label.value = ''
  voiceChannel()
}
let tap: InstanceType<typeof globalThis.MediaStreamAudioSourceNode> | undefined
async function refresh() {
  tap?.disconnect()
  tap = undefined
  reset()
  const { broadcast, mic } = props
  if (broadcast && mic && !globalThis.document.hidden) {
    const id = generation
    try {
      const ctx = outdoorAudio()
      if (!ctx?.audioWorklet) throw Error()
      loaded ??= ctx.audioWorklet.addModule(capture)
      await loaded
      if (id !== generation) return
      node = new globalThis.AudioWorkletNode(ctx, 'loima-capture', { numberOfOutputs: 0 })
      node.port.onmessage = (e) => {
        if (id !== generation) return
        frames.push(e.data)
        if (frames.length > 6) frames.shift()
      }
      tap = ctx.createMediaStreamSource(mic)
      tap.connect(node)
      voiceChannel({ area: session.forest ? 'forest' : 'village', frames, receive, broadcast })
    } catch {
      loaded = undefined
    }
    return
  }
  if (!disabled.value && !globalThis.document.hidden)
    voiceChannel({ area: session.forest ? 'forest' : 'village', frames, receive })
}
watch([disabled, () => props.broadcast, () => props.mic, () => session.forest], refresh, {
  flush: 'sync',
})
function key(e: InstanceType<typeof globalThis.KeyboardEvent>) {
  if (disabled.value || e.code !== 'KeyC') return
  if (e.type === 'keyup') stop()
  else if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) void start()
}
function press(e: InstanceType<typeof globalThis.PointerEvent>) {
  if (e.button !== 0) return
  ;(e.currentTarget as InstanceType<typeof globalThis.HTMLElement>).setPointerCapture(e.pointerId)
  void start()
}
function blur() {
  if (!props.broadcast) stop()
}
onMounted(() => {
  refresh()
  globalThis.addEventListener('keydown', key)
  globalThis.addEventListener('keyup', key)
  globalThis.addEventListener('blur', blur)
  globalThis.document.addEventListener('visibilitychange', refresh)
})
onUnmounted(() => {
  tap?.disconnect()
  reset()
  globalThis.clearTimeout(timer)
  globalThis.removeEventListener('keydown', key)
  globalThis.removeEventListener('keyup', key)
  globalThis.removeEventListener('blur', blur)
  globalThis.document.removeEventListener('visibilitychange', refresh)
})
</script>
<template>
  <div v-if="!disabled" class="voice">
    <button
      type="button"
      aria-label="Говорить рядом"
      aria-keyshortcuts="C"
      title="Удерживай C или кнопку · Радиус 18 м"
      :aria-pressed="speaking"
      @pointerdown.prevent="press"
      @lostpointercapture="stop"
      @pointerup="stop"
      @pointercancel="stop"
      @contextmenu.prevent
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <rect x="9" y="2" width="6" height="13" rx="3" />
        <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6" />
      </svg>
      <span>{{ speaking ? 'Говорю' : waiting ? 'Доступ…' : 'C · Говорить' }}</span>
    </button>
    <output v-if="label || speaking || waiting">{{
      speaking ? 'В эфире · 18 м' : waiting ? 'Запуск микрофона…' : label
    }}</output>
  </div>
</template>
<style scoped>
.voice {
  position: fixed;
  left: var(--l, 24px);
  top: 45%;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 6px;
  pointer-events: none;
}
.voice button,
.voice output {
  border: 1px solid #ffffff55;
  background: #10251ee8;
  color: #fff;
  border-radius: 20px;
  padding: 10px;
  font: 600 13px system-ui;
}
.voice button {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 46px;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}
.voice button[aria-pressed='true'] {
  background: #dcf69b;
  color: #14251e;
  box-shadow: 0 0 0 5px #dcf69b44;
}
.voice output {
  max-width: 48vw;
  overflow-wrap: anywhere;
}
@media (pointer: coarse), (max-width: 820px) {
  .voice button span {
    display: none;
  }
  .voice button {
    border-radius: 50%;
    width: 48px;
    justify-content: center;
  }
  .voice {
    top: auto;
    bottom: calc(var(--b, 12px) + clamp(104px, 30vmin, 144px) + 10px);
  }
}
</style>
