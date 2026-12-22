import { outdoorAudio } from './MovementAudio'
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { phoneRequest } from '../stores/profile'
type Person = { id: string; name: string; forest: boolean; driver: boolean }
type Message = { id: string; from: string; name: string; to: string; text: string }
type Call = {
  id: string
  peer: string
  name: string
  outgoing: boolean
  accepted: boolean
  sdp?: string
}
type Book = { self: string; people: Person[]; messages: Message[]; call: Call | null }

export const pickupRequest = 'Забери меня, пожалуйста, у навеса в начале лесной тропы.'
export function usePhone() {
  const book = ref<Book>({ self: '', people: [], messages: [], call: null })
  const call = computed(() => book.value.call)
  const status = ref(''),
    error = ref(''),
    notice = ref(''),
    alerts = ref<Message[]>([]),
    open = ref(false)
  const selected = ref('all'),
    draft = ref(''),
    muted = ref(false)
  const contact = computed(() => book.value.people.find((p) => p.id === selected.value))
  const history = computed(() =>
    book.value.messages.filter((m) =>
      selected.value === 'all'
        ? m.to === 'all'
        : m.to !== 'all' && (m.from === selected.value || m.to === selected.value),
    ),
  )
  const unread = computed(() => alerts.value.length)
  const thread = (m: Message) => (m.to === 'all' ? 'all' : m.from)
  const pending = (id: string) => alerts.value.filter((m) => thread(m) === id).length
  const preview = ref<Message>()
  function read(id: string) {
    selected.value = id
    alerts.value = alerts.value.filter((m) => thread(m) !== id)
    if (preview.value && thread(preview.value) === id) preview.value = undefined
  }
  let timer = 0,
    live = true,
    serial = Promise.resolve(),
    stream: MediaStream | undefined,
    pc: RTCPeerConnection | undefined,
    starting = false
  const speaker = new Audio()
  speaker.autoplay = true
  let last = '',
    ringtone = 0,
    deadline = 0,
    hide = 0,
    dismiss = 0
  function release() {
    pc?.close()
    pc = undefined
    stream?.getTracks().forEach((t) => t.stop())
    stream = undefined
    speaker.srcObject = null
    muted.value = false
    status.value = ''
  }
  const tones = new Set<OscillatorNode>()
  function silence() {
    clearInterval(ringtone)
    clearTimeout(deadline)
    for (const tone of tones) tone.stop()
    tones.clear()
    if (ringtone) navigator.vibrate?.(0)
    ringtone = 0
  }
  function ring(voice = false) {
    if (document.hidden) return
    if (voice) navigator.vibrate?.([260, 120, 260])
    const sound = outdoorAudio()
    if (!sound || sound.state !== 'running') return
    const notes = voice ? [659, 880, 988, 880, 659, 880] : [660, 880]
    notes.forEach((hz, i) => {
      const osc = sound.createOscillator(),
        gain = sound.createGain()
      const t = sound.currentTime + i * 0.16
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(voice ? 0.145 : 0.055, t + 0.016)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.155)
      osc.connect(gain).connect(sound.destination)
      if (voice) {
        tones.add(osc)
        osc.onended = () => tones.delete(osc)
      }
      osc.start(t)
      osc.stop(t + 0.16)
    })
  }
  function startRing() {
    silence()
    ring(true)
    ringtone = window.setInterval(() => ring(true), 2100)
    deadline = window.setTimeout(silence, 30000)
  }
  function send(input: Record<string, string> = {}) {
    const task = serial.then(async () => {
      if (!live) return
      const data = await phoneRequest<Book>(input)
      if (!live) return
      if (input.op) error.value = ''
      const prev = call.value
      data.people.sort((a, b) => Number(b.driver) - Number(a.driver))
      book.value = data
      const c = data.call
      if (prev && prev.id !== c?.id) {
        release()
        notice.value =
          !prev.accepted && !prev.outgoing && input.op !== 'end'
            ? 'Пропущенный звонок · ' + prev.name
            : 'Звонок завершён'
      }
      if (!c || c.accepted || c.outgoing) {
        if (ringtone) silence()
      } else if (prev?.id !== c.id) {
        error.value = ''
        startRing()
      }
      if (c?.accepted && !starting && !pc && (c.outgoing || c.sdp)) void connect(c)
      if (c?.outgoing && c.sdp && pc && !pc.remoteDescription)
        await pc.setRemoteDescription({ type: 'answer', sdp: c.sdp })
      const msgs = data.messages
      const fresh = msgs
        .slice(last ? msgs.findIndex((m) => m.id === last) + 1 : 0)
        .filter(
          (m) =>
            m.from !== data.self &&
            (!open.value || (m.to === 'all' ? 'all' : m.from) !== selected.value),
        )
      last = msgs.at(-1)?.id ?? ''
      if (fresh.length) {
        alerts.value = [...alerts.value, ...fresh].slice(-60)
        const m = fresh.at(-1)!
        preview.value = m
        clearTimeout(dismiss)
        dismiss = window.setTimeout(() => (preview.value = undefined), 7000)
        ring()
      }
      if (notice.value && (fresh.length || (prev && !c))) {
        clearTimeout(hide)
        hide = window.setTimeout(() => (notice.value = ''), 6000)
      }
    })
    serial = task.catch(() => {
      if (input.op) error.value = 'Игрок недоступен или занят. Попробуй ещё раз.'
    })
    return task
  }
  async function dial(op: 'accept' | 'ring') {
    if (starting) return
    starting = true
    const before = call.value
    if (op === 'accept') silence()
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!live || before?.id !== call.value?.id) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream = media
      await send(op === 'accept' ? { op, call: before!.id } : { op, to: selected.value })
    } catch {
      release()
      error.value = 'Звонок недоступен. Проверь микрофон или напиши сообщение.'
    } finally {
      starting = false
    }
  }
  function end() {
    silence()
    const id = call.value?.id
    release()
    if (id) void send({ op: 'end', call: id }).catch(() => {})
  }
  async function connect(c: Call) {
    if (!stream) {
      end()
      return
    }
    starting = true
    status.value = 'Соединение…'
    try {
      const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
      pc = peer
      peer.ontrack = (e) => {
        speaker.srcObject = e.streams[0]
        void speaker.play().catch(() => {
          error.value = 'Нажми «Включить звук»'
        })
      }
      peer.onconnectionstatechange = () => {
        if (pc !== peer) return
        if (peer.connectionState === 'connected') status.value = 'Разговор'
        if (peer.connectionState === 'failed') {
          end()
          error.value = 'Нет голосовой связи. Попробуй написать.'
        }
      }
      for (const track of stream.getTracks()) peer.addTrack(track, stream)
      if (!c.outgoing) await peer.setRemoteDescription({ type: 'offer', sdp: c.sdp })
      await peer.setLocalDescription(
        c.outgoing ? await peer.createOffer() : await peer.createAnswer(),
      )
      await new Promise<void>((resolve) => {
        if (peer.iceGatheringState === 'complete') return resolve()
        const timeout = setTimeout(resolve, 2400)
        peer.onicegatheringstatechange = () => {
          if (peer.iceGatheringState === 'complete') {
            clearTimeout(timeout)
            resolve()
          }
        }
      })
      if (peer !== pc) return
      await send({
        op: c.outgoing ? 'offer' : 'answer',
        call: c.id,
        sdp: peer.localDescription!.sdp,
      })
      setTimeout(() => {
        if (pc === peer && peer.connectionState !== 'connected') {
          end()
          error.value = 'Связь не установлена'
        }
      }, 18000)
    } catch {
      if (call.value?.id === c.id) {
        end()
        error.value = 'Не удалось установить голосовую связь'
      }
    } finally {
      starting = false
    }
  }
  function mute() {
    muted.value = !muted.value
    stream?.getAudioTracks().forEach((t) => (t.enabled = !muted.value))
  }
  async function message(text = draft.value) {
    if (!text.trim()) return
    try {
      await send({ op: 'message', to: selected.value, text: text.trim() })
      if (text === draft.value) draft.value = ''
    } catch {}
  }
  async function poll() {
    if (!live) return
    if (!document.hidden)
      try {
        await send()
      } catch {
        if (pc || stream) end()
      }
    if (live) timer = window.setTimeout(poll, call.value ? 550 : open.value ? 850 : 1450)
  }
  onMounted(() => {
    void poll()
    window.addEventListener('pagehide', end)
  })
  onUnmounted(() => {
    live = false
    release()
    clearTimeout(timer)
    clearTimeout(dismiss)
    clearTimeout(hide)
    silence()
    window.removeEventListener('pagehide', end)
  })
  return {
    book,
    call,
    contact,
    history,
    selected,
    draft,
    open,
    notice,
    error,
    unread,
    preview,
    pending,
    thread,
    read,
    alerts,
    status,
    muted,
    dial,
    end,
    mute,
    message,
    play: () => speaker.play(),
  }
}
