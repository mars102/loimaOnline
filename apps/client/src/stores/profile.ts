import { voicePacket, type VoiceFrame } from '../systems/Proximity'
import { reactive } from 'vue'
type Data = { trip: Record<string, unknown> | null; stag: boolean }
type Player = {
  nickname?: string
  vkName?: string | null
  id: number
  name: string
  data: Data
  rev: number
  code?: string
  sessionToken?: string
}
let current: Player | undefined
let sending = false,
  dirty = false,
  conflict = false
const marker = 'loima.connected'
export const profile = reactive({
  name: '',
  status: '',
  ready: false,
  vk: false,
  vkUrl: '',
  nickname: '',
  vkName: '',
  visible: false,
  network: '',
  room: 'village',
  roomName: 'Лойма',
  invite: '',
})
function local(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function connect(value: boolean) {
  try {
    if (value) localStorage.setItem(marker, '1')
    else localStorage.removeItem(marker)
  } catch {}
}
// Estimate server time at the midpoint of the request. Ignore slow samples
// once connected so that a stalled request cannot move the bus backwards.
let offset: number | undefined
export function worldSeconds() {
  return profile.visible && offset !== undefined ? (performance.now() + offset) / 1000 : undefined
}
export function phoneRequest<T>(input: object) {
  return request<T>('phone', { ...input, room: profile.room })
}
async function request<T = Player>(action: string, input: unknown = {}): Promise<T> {
  const sent = performance.now()
  const res = await fetch('/api/' + action, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Loima': '1',
      ...(current?.sessionToken ? { Authorization: 'Bearer ' + current.sessionToken } : {}),
    },
    body: JSON.stringify(input),
    keepalive: true,
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) throw new Error(String(res.status))
  const received = performance.now()
  const server = Number(res.headers.get('X-Loima-Time'))
  if (server > 0 && Number.isFinite(server)) {
    const sample = server - (sent + received) / 2
    if (offset === undefined || (Math.abs(sample - offset) > 1000 && received - sent < 300))
      offset = sample
    else if (received - sent < 300) offset += 0.1 * (sample - offset)
  }
  return res.json()
}
export async function restoreProfile() {
  const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
  if (params.has('vk_app_id') || params.has('viewer_id') || params.has('auth_key')) {
    profile.vk = true
    void import('@vkontakte/vk-bridge')
      .then(({ default: bridge }) => bridge.send('VKWebAppInit'))
      .catch(() => {})
    const query = new URLSearchParams()
    params.forEach((value, key) => {
      if (key.startsWith('vk_') || ['sign', 'auth_key', 'api_id', 'viewer_id'].includes(key))
        query.append(key, value)
    })
    try {
      current = await request<Player>('vk', { query: query.toString() })
      profile.name = current.name
      profile.status = 'Прогресс загружен'
    } catch {
      profile.status = 'Вход ВК не удался. Игра без сохранения. Перезапустите из ВК.'
    }
  } else if (local(marker)) {
    try {
      current = await request<Player>('me')
      profile.name = current.name
      profile.status = 'Прогресс загружен'
    } catch {
      profile.status = 'Профиль недоступен. Сейчас вы играете как гость.'
    }
  }
  if (current) {
    profile.nickname = current.nickname ?? (profile.vk ? '' : current.name)
    profile.vkName = current.vkName ?? ''
    recover(current)
  }
  if (!profile.vk && typeof window !== 'undefined') {
    void request<{ vkAppId: string | null }>('config')
      .then(({ vkAppId }) => {
        if (vkAppId && /^[1-9]\d*$/.test(vkAppId)) profile.vkUrl = 'https://vk.com/app' + vkAppId
      })
      .catch(() => {})
  }
  profile.ready = true
}
export function readProgress(stag = false) {
  if (!current && profile.vk) return null
  if (!current) return local(stag ? 'loima.achievement.stag' : 'loima.trip.v2')
  return stag ? (current.data.stag ? '1' : null) : JSON.stringify(current.data.trip)
}
export async function account(action: 'register' | 'login' | 'logout', value: string) {
  const input =
    action === 'register'
      ? {
          name: value,
          data: { trip: JSON.parse(readProgress() || 'null'), stag: readProgress(true) === '1' },
        }
      : { code: value }
  const result = await request(action, input)
  connect(action !== 'logout')
  return result.code
}
// A tab may close while an earlier snapshot is still in flight. Only replay
// the next snapshot if the server still has its base or that exact earlier save.
let inFlight: string | undefined
let pending: string | undefined
const pendingKey = (player: Player) => 'loima.pending.' + player.id
function cache(player: Player) {
  pending = JSON.stringify({ rev: player.rev, data: player.data, inFlight })
  try {
    localStorage.setItem(pendingKey(player), pending)
  } catch {}
}
function clearPending(player: Player) {
  try {
    if (local(pendingKey(player)) === pending) localStorage.removeItem(pendingKey(player))
  } catch {}
}
function recover(player: Player) {
  pending = local(pendingKey(player)) ?? undefined
  if (!pending) return
  try {
    const saved = JSON.parse(pending)
    if (typeof saved?.data?.stag !== 'boolean' || !Number.isSafeInteger(saved.rev)) return
    const server = JSON.stringify(player.data)
    if (server === JSON.stringify(saved.data)) return clearPending(player)
    if (saved.rev !== player.rev && !(saved.rev + 1 === player.rev && saved.inFlight === server)) {
      profile.status = 'На сервере другая версия. Загружен серверный прогресс.'
      return
    }
    player.data = saved.data
    dirty = true
    void flush()
  } catch {
    /* Ignore damaged local data. */
  }
}
if (typeof window !== 'undefined') window.addEventListener('online', () => void flush())
async function flush() {
  if (!current || sending || conflict || !dirty) return
  inFlight = JSON.stringify(current.data)
  cache(current)
  sending = true
  dirty = false
  profile.status = 'Сохранение…'
  try {
    const { rev } = await request('save', { id: current.id, rev: current.rev, data: current.data })
    current.rev = rev
    inFlight = undefined
    if (!dirty) clearPending(current)
    profile.status = 'Сохранено'
  } catch (e) {
    conflict = e instanceof Error && ['409', '401', '400'].includes(e.message)
    dirty = true
    profile.status = conflict
      ? 'Сохранение остановлено. Проверьте профиль и обновите страницу.'
      : 'Нет связи. Повторим сохранение через 10 секунд.'
    sending = false
    if (!conflict) setTimeout(flush, 10000)
    return
  }
  sending = false
  if (dirty) void flush()
}
export function writeProgress(value: string, stag = false) {
  if (!current) {
    if (profile.vk) return
    localStorage.setItem(stag ? 'loima.achievement.stag' : 'loima.trip.v2', value)
    return
  }
  if (stag) current.data.stag = true
  else current.data.trip = JSON.parse(value)
  dirty = true
  if (sending) cache(current)
  void flush()
}

export async function saveIdentity(nickname: string, vkName: string | null) {
  if (!current) throw new Error('401')
  const data = await request<{ name: string; nickname: string; vkName: string | null }>(
    'identity',
    { nickname, vkName },
  )
  profile.name = data.name
  profile.nickname = data.nickname
  profile.vkName = data.vkName ?? ''
}
export async function vkDisplayName() {
  const { default: bridge } = await import('@vkontakte/vk-bridge')
  const user = await bridge.send('VKWebAppGetUserInfo')
  const params = new URLSearchParams(location.search)
  if (String(user.id) !== (params.get('vk_user_id') || params.get('viewer_id')))
    throw new Error('VK')
  return [user.first_name, user.last_name].filter(Boolean).join(' ').trim()
}
export type Neighbor = {
  ringing?: boolean
  id: string
  name: string
  x: number
  z: number
  yaw: number
}
export function nearby(
  position: { x: number; z: number; yaw: number } | { leave: true } | { away: true },
) {
  const voice = 'x' in position ? voicePacket('village') : undefined
  return request<Neighbor[] | { players: Neighbor[]; voice: VoiceFrame[] }>('nearby', {
    ...position,
    room: profile.room,
    voice: voice?.payload,
  }).then((data) => {
    if (Array.isArray(data)) return data
    voice?.receive(data.voice)
    return data.players
  })
}

export type Room = { id: string; name: string; private: boolean; online: number; capacity: number }
export function listRooms() {
  return request<Room[]>('rooms')
}
export async function enterRoom(input: { room: string } | { name: string; private: boolean }) {
  const r = await request<Room>('room' in input ? 'joinRoom' : 'createRoom', input)
  profile.room = r.id
  profile.roomName = r.name
  profile.invite = r.private ? r.id : ''
  profile.network = ''
  profile.visible = true
}

export type AnimalPoint = { id: string; x: number; z: number }
export type Pose = AnimalPoint & { yaw: number; y: number }
export type StagPose = {
  x: number
  z: number
  yaw: number
  visible: boolean
  mode: 'walk' | 'alert' | 'graze' | 'flee'
}
export type Battle = {
  stag: StagPose | null
  wave: number
  wait: number
  bites: number
  wolves: { index: number; x: number; z: number; yaw: number; mode: string; attacking: boolean }[]
}
export type VehicleCommand = 'drive' | 'sit' | 'attach' | 'detach' | 'leave'
export type RigPose = { x: number; z: number; yaw: number; speed: number }
export type RigState = RigPose & {
  stamp: number
  sx: number
  sz: number
  angle: number
  attached: boolean
  driver: string | null
  passenger: string | null
  seat: 'drive' | 'sit' | null
  error: string
}
export type ForestSnapshot = {
  now: number
  fires: { x: number; z: number }[]
  reports: { seq: number; x: number; z: number }[]
  heard: number
  vehicle: RigState
  battle: Battle | null
  epoch: string
  revision: number
  kills: (AnimalPoint & { taken: number })[]
  poses: Pose[]
  players: Neighbor[]
}
export function forestSync(input: {
  fire?: { x: number; z: number }
  shotId?: number
  heard?: number
  vehicle?: RigPose & { command?: VehicleCommand }
  call?: { x: number; z: number; bearing: number }
  shot: boolean
  sheltered: boolean
  epoch: string
  x: number
  z: number
  yaw: number
  revision: number
  dead: AnimalPoint[]
  live: Pose[]
}) {
  const voice = voicePacket('forest')
  return request<ForestSnapshot & { voice?: VoiceFrame[] }>('forest', {
    ...input,
    room: profile.room,
    voice: voice?.payload,
  }).then((data) => {
    voice?.receive(data.voice ?? [])
    return data
  })
}
export async function harvest(epoch: string, animal: string, credit: (pelt: boolean) => void) {
  if (!current || conflict) throw new Error('conflict')
  if (sending || dirty) {
    void flush()
    throw new Error('busy')
  }
  sending = true
  try {
    // Keep the original revision across retries. A lost response must
    // never turn a second click into a second inventory increment.
    const input = { room: profile.room, epoch, animal, rev: current.rev }
    const claim = () => request<{ pelt: boolean; rev: number }>('harvest', input)
    const result = await claim().catch((error) => {
      if (/^4\d\d$/.test(error.message)) throw error
      return claim()
    })
    current.rev = result.rev
    credit(result.pelt)
  } finally {
    sending = false
    if (dirty) void flush()
  }
}
