import { forestStartZ } from '../../packages/shared/src/index.ts'
import { encounter } from './encounter.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { URL, URLSearchParams } from 'node:url'
import process from 'node:process'
const token = () => randomBytes(24).toString('base64url')
const hash = (value) => createHash('sha256').update(value).digest('hex')

function verifyLaunch(query) {
  const app = process.env.VK_APP_ID,
    secret = process.env.VK_APP_SECRET
  if (!app || !secret || typeof query !== 'string') return
  const params = new URLSearchParams(query)
  const signed = params.has('vk_app_id')
  const id = params.get(signed ? 'vk_user_id' : 'viewer_id')
  if (!/^[1-9]\d{0,18}$/.test(id) || params.get(signed ? 'vk_app_id' : 'api_id') !== app) return
  let expected, proof
  if (signed) {
    const timestamp = Number(params.get('vk_ts'))
    if (!Number.isSafeInteger(timestamp) || Math.abs(timestamp - Date.now() / 1000) > 600) return
    const fields = new URLSearchParams()
    for (const [key, value] of params)
      if (key.startsWith('vk_')) {
        if (fields.has(key)) return
        fields.set(key, value)
      }
    fields.sort()
    expected = createHmac('sha256', secret).update(fields.toString()).digest('base64url')
    proof = params.get('sign')
  } else {
    if (process.env.VK_GAME_AUTH !== '1') return
    expected = createHash('md5').update([app, id, secret].join('_')).digest('hex')
    proof = params.get('auth_key')
  }
  if (
    proof &&
    Buffer.byteLength(proof) === expected.length &&
    timingSafeEqual(Buffer.from(proof), Buffer.from(expected))
  )
    return app + ':' + id
}
const animalLimits = new Map([
  ['Лось', 2],
  ['Кабан', 3],
  ['Лиса', 2],
  ['Wolf', 12],
  ['Forest stag', 1],
  ['Медведь', 1],
  ['Hare', 10],
  ['Squirrel', 9],
  ['Crow', 10],
  ['Grouse', 9],
  ['Partridge', 48],
])

function valid(data) {
  if (!data || typeof data.stag !== 'boolean') return false
  const t = data.trip
  if (t === null) return true
  const count = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 100000000
  return (
    ['empty', 'call', 'bottle'].includes(t.item) &&
    count(t.cans) &&
    t.cans <= 99 &&
    count(t.eaten) &&
    t.eaten <= t.cans &&
    [t.earnings, t.meat, t.pelts, t.fish, ...Object.values(t.catchCounts ?? {})].every(
      (v) => v === undefined || count(v),
    ) &&
    [t.owned, t.worn].every(
      (list) =>
        list === undefined ||
        (Array.isArray(list) && list.every((v) => ['Шуба', 'Варежки', 'Носки'].includes(v))),
    )
  )
}

export function localProfiles() {
  const file = new URL('../../.env', import.meta.url)
  if (existsSync(file)) {
    const env = parseEnv(readFileSync(file, 'utf8'))
    for (const key of ['VK_APP_ID', 'VK_APP_SECRET']) {
      if (env[key]) process.env[key] ??= env[key]
    }
  }
  return profiles()
}

// Occupants are transient forest session IDs. Only the driver publishes motion.
function transport(room, hunters, me, input, now) {
  const v = (room.vehicle ??= {
    x: 0,
    z: forestStartZ,
    yaw: 0,
    speed: 0,
    attached: false,
    sx: 0,
    sz: forestStartZ + 2.65,
    angle: 0,
    driver: null,
    passenger: null,
    stamp: now,
  })
  const occupant = (id) => hunters.find((h) => h.id === id && h.until > now)
  if (!occupant(v.driver)) {
    v.driver = null
    v.speed = 0
  }
  if (!occupant(v.passenger)) v.passenger = null
  // Return abandoned equipment when a new party reaches the trailhead.
  if (
    v.driver ||
    v.passenger ||
    hunters.some(
      (h) => Math.hypot(h.x - v.x, h.z - v.z) < 12 || Math.hypot(h.x - v.sx, h.z - v.sz) < 12,
    )
  )
    v.lastSeen = now
  else if (now - (v.lastSeen ?? v.stamp) > 45000 && Math.hypot(me.x, me.z - forestStartZ) < 5) {
    room.vehicle = undefined
    return transport(room, hunters, me, input, now)
  }
  const near = Math.hypot(me.x - v.x, me.z - v.z) < 3.6
  const nearSled = Math.hypot(me.x - v.sx, me.z - v.sz) < 2.9
  const moving = Math.abs(v.speed) > 0.7
  const cmd = input.vehicle?.command
  if (v.driver === me.id && (!cmd || cmd === 'leave')) {
    const { x, z, yaw, speed } = input.vehicle ?? {}
    const delta = Math.min(1.5, Math.max(0, (now - v.stamp) / 1000))
    if (
      [x, z, yaw, speed].every(Number.isFinite) &&
      Math.abs(x) < 100 &&
      z > -100 &&
      z < forestStartZ + 100 &&
      Math.abs(speed) <= 12.1 &&
      Math.hypot(x - v.x, z - v.z) <= delta * 15 + 1
    ) {
      Object.assign(v, { x, z, yaw, speed, stamp: now })
    }
  }
  let error = ''
  if (cmd === 'leave') {
    if (v.driver === me.id) {
      v.driver = null
      v.speed = 0
    }
    if (v.passenger === me.id) v.passenger = null
  } else if (cmd && me.sheltered) error = 'Сначала выйди на улицу'
  else if (cmd === 'drive') {
    if (!near || v.passenger === me.id || (v.driver && v.driver !== me.id))
      error = 'Место водителя недоступно'
    else {
      v.driver = me.id
      v.stamp = now
    }
  } else if (cmd === 'sit') {
    if (
      !v.attached ||
      moving ||
      !nearSled ||
      v.driver === me.id ||
      (v.passenger && v.passenger !== me.id)
    )
      error = 'Сани недоступны'
    else v.passenger = me.id
  } else if (cmd === 'attach' || cmd === 'detach') {
    if (moving || v.passenger || !near || !nearSled || Math.hypot(v.x - v.sx, v.z - v.sz) > 4)
      error = 'Остановись рядом с пустыми санями'
    else v.attached = cmd === 'attach'
  }
  if (v.attached) {
    v.sx = v.x + 2.65 * Math.sin(v.yaw)
    v.sz = v.z + 2.65 * Math.cos(v.yaw)
    v.angle = v.yaw
  }
  const driver = occupant(v.driver),
    passenger = occupant(v.passenger)
  if (driver) Object.assign(driver, { x: v.x, z: v.z, yaw: v.yaw })
  if (passenger) Object.assign(passenger, { x: v.sx, z: v.sz, yaw: v.angle })
  return { ...v, seat: v.driver === me.id ? 'drive' : v.passenger === me.id ? 'sit' : null, error }
}

// Match whole tokens so ordinary words such as «страхуй» and «мебель» survive.
const lookalikes = {
  a: 'а',
  b: 'в',
  c: 'с',
  e: 'е',
  k: 'к',
  m: 'м',
  o: 'о',
  p: 'р',
  t: 'т',
  x: 'х',
  y: 'у',
  u: 'и',
  0: 'о',
  3: 'з',
  ё: 'е',
}
const obscene =
  /^(?:(?:на|по|за|до|от|вы|про|при|под|раз|об|о|с|в|у|пере|ни|не|рас|ис|долбо|мозго|одно)?[ъь]?(?:ху[йеяию]|хули$|пизд|пезд|бля(?:д|т|ц)|еб(?:а|у|и|л|н|е|о|ы|т|к)|еб$)|бля$|су(?:ка|ки|ку|кой|чар|чк)|муда[кч]|гандон|пид(?:ор|ар|ер)|залуп|хер(?:а|ня|ню|ни|ом|ов|$)|дерьм|говн)/u
function filterMessage(text) {
  return text.replace(
    /[\p{L}\p{N}][\p{L}\p{N}\p{M}\p{Cf}]*(?:[.*_-]+[\p{L}\p{N}][\p{L}\p{N}\p{M}\p{Cf}]*)*/gu,
    (word) => {
      const folded = Array.from(
        word
          .normalize('NFKC')
          .toLowerCase()
          .replace(/[\p{M}\p{Cf}.*_-]/gu, ''),
        (c) => lookalikes[c] ?? c,
      )
        .join('')
        .replace(/(.)\1+/gu, '$1')
      return obscene.test(folded) ? '***' : word
    },
  )
}

export function profiles(file = join(homedir(), '.loima-dev.sqlite'), production = false) {
  const db = new DatabaseSync(file)
  const nearby = new Map()
  const capacity = 20
  // Private room IDs are bearer invitations. Only public IDs appear in listings.
  const rooms = new Map([['village', { id: 'village', name: 'Лойма', private: false }]])
  function prune(now) {
    for (const [id, p] of nearby) if (p.until <= now) nearby.delete(id)
    for (const [id, r] of rooms) if (r.expires <= now) rooms.delete(id)
  }
  // Mailboxes live only for this room visit. No account IDs or login tokens leave the server.
  function phone(room, player, sid, input, send) {
    const now = Date.now()
    prune(now)
    const member = nearby.get(player)
    if (!room || !member || member.room !== room.id || member.sid !== sid) return send(403)
    member.until = now + 6000
    if (member.forest) member.forest.until = member.until
    const list = [...nearby.values()].filter((p) => p.room === room.id)
    const me = member.phone
    const peers = list.map((p) => p.phone)
    const other = peers.find((p) => p.id === input.to && p !== me)
    for (const p of peers) {
      const c = p.call
      if (c && (c.until <= now || !peers.some((q) => q !== p && q.call === c))) p.call = null
    }
    const op = input.op
    if (op === 'message') {
      const text = typeof input.text === 'string' ? input.text.trim() : ''
      if (!text || text.length > 240) return send(400)
      if (!other && input.to !== 'all') return send(404)
      if (now - me.sent < 400) return send(429)
      me.sent = now
      const msg = {
        id: token(),
        from: me.id,
        name: me.name,
        to: input.to,
        text: filterMessage(text),
      }
      for (const p of peers)
        if (p === me || p === other || input.to === 'all') {
          p.messages.push(msg)
          if (p.messages.length > 60) p.messages.shift()
        }
    } else if (op === 'ring') {
      if (!other) return send(404)
      if (me.call || other.call) return send(409)
      if (now - me.rang < 4000) return send(429)
      me.rang = now
      me.call = other.call = { id: token(), caller: me.id, until: now + 30000, accepted: false }
    } else if (op) {
      const c = me.call
      if (!c || input.call !== c.id) return send(409)
      const caller = c.caller === me.id
      if (op === 'end') {
        for (const p of peers) if (p.call === c) p.call = null
      } else if (op === 'speaker' && c.accepted) {
        c.speakers ??= new Set()
        const enabled = input.enabled === 'yes'
        if (enabled !== c.speakers.has(me.id)) {
          if (enabled) c.speakers.add(me.id)
          else c.speakers.delete(me.id)
          c.broadcast = c.speakers.size ? token() : undefined
        }
      } else if (op === 'accept' && !caller && !c.accepted) {
        c.accepted = true
        c.until = now + 30000
      } else if (
        c.accepted &&
        typeof input.sdp === 'string' &&
        input.sdp.startsWith('v=0') &&
        input.sdp.length < 7000
      ) {
        if (op === 'offer' && caller && !c.offer) c.offer = input.sdp
        else if (op === 'answer' && !caller && c.offer && !c.answer) {
          c.answer = input.sdp
          c.until = now + 3600000
        } else return send(400)
      } else return send(400)
    }
    const call = me.call
    const peer = call && peers.find((p) => p !== me && p.call === call)
    return send(200, {
      self: me.id,
      people: list
        .filter((p) => p !== member)
        .map((p) => ({
          id: p.phone.id,
          name: p.phone.name,
          forest: !!p.forest,
          driver: !!p.forest && p.forest.id === room.vehicle?.driver,
        })),
      messages: me.messages,
      call: peer
        ? {
            id: call.id,
            peer: peer.id,
            name: peer.name,
            outgoing: call.caller === me.id,
            accepted: call.accepted,
            loud: call.speakers?.has(me.id) ?? false,
            peerLoud: call.speakers?.has(peer.id) ?? false,
            broadcast: call.broadcast,
            sdp: call.caller === me.id ? call.answer : call.offer,
          }
        : null,
    })
  }
  // Only enqueue audio for listeners who were in range at capture time.
  // Check again on delivery. No audio goes to SQLite.
  function voice(member, input, now) {
    const inbox = member.phone
    const location = (p) => p.forest ?? p.point
    const distance = (p, origin = member) => {
      const a = location(origin),
        b = location(p)
      if (
        !a ||
        !b ||
        p.room !== member.room ||
        p.until <= now ||
        a.epoch !== b.epoch ||
        a.sheltered !== b.sheltered ||
        now - p.positionTime > 1200
      )
        return Infinity
      return Math.hypot(a.x - b.x, a.z - b.z)
    }
    const packets = inbox.audio ?? []
    inbox.audio = []
    inbox.listening = !!input.voice
    if (!inbox.listening) return []
    const broadcast = input.voice.broadcast
    const shared = (phone, key) => !!key && phone.call?.broadcast === key && phone.call.until > now
    if (broadcast || inbox.call) {
      if (!shared(inbox, broadcast)) return []
    }
    const partner =
      broadcast &&
      [...nearby.values()].find(
        (p) =>
          p !== member &&
          p.room === member.room &&
          p.phone.call === inbox.call &&
          p.until > now &&
          now - p.positionTime < 1200,
      )
    if (broadcast && !partner) return []
    const audio = input.voice.audio
    if (
      typeof audio === 'string' &&
      audio.length <= 2560 &&
      audio.length % 4 === 0 &&
      /^[a-zA-Z0-9+/]+={0,2}$/.test(audio)
    ) {
      for (const listener of nearby.values()) {
        if (listener === member || !listener.phone.listening || listener.phone.call) continue
        // Avoid echo when both loudspeakers are in range.
        let origin = member
        if (partner) {
          const active = inbox.call.speakers
          const local = active.has(inbox.id) ? distance(listener) : Infinity
          const remote = active.has(partner.phone.id) ? distance(listener, partner) : Infinity
          if (local >= 3 && remote >= 3) continue
          if (remote < 3 && Math.min(2, 3 - local) < 0.35 * Math.min(2, 3 - remote))
            origin = partner
        }
        if (distance(listener, origin) >= (broadcast ? 3 : 18)) continue
        const queue = (listener.phone.audio ??= [])
        queue.push({
          sender: inbox.id,
          origin: origin.phone.id,
          broadcast,
          now,
          audio,
          epoch: origin.forest?.epoch,
          sheltered: origin.forest?.sheltered,
        })
        if (queue.length > 24) queue.shift()
      }
    }
    if (inbox.call) return []
    const out = []
    for (const packet of packets) {
      if (
        now - packet.now > 600 ||
        packet.epoch !== member.forest?.epoch ||
        packet.sheltered !== member.forest?.sheltered
      )
        continue
      const sender = [...nearby.values()].find((p) => p.phone.id === packet.sender)
      if (!sender) continue
      const origin =
        packet.origin === packet.sender
          ? sender
          : [...nearby.values()].find((p) => p.phone.id === packet.origin)
      if (!origin) continue
      if (packet.broadcast) {
        if (
          !shared(sender.phone, packet.broadcast) ||
          origin.phone.call !== sender.phone.call ||
          !origin.phone.call.speakers.has(origin.phone.id)
        )
          continue
      } else if (sender.phone.call) continue
      const d = distance(origin)
      if (d < (packet.broadcast ? 3 : 18))
        out.push({
          id: sender.phone.id,
          name: packet.broadcast ? 'Громкая связь' : sender.phone.name,
          distance: d,
          audio: packet.audio,
          speaker: packet.broadcast
            ? packet.origin === packet.sender
              ? 'local'
              : 'phone'
            : undefined,
        })
    }
    return out
  }
  // Expose only the audible state, never the caller or call signalling.
  function audiblePhone(listener, other, now) {
    const c = other.phone.call
    if (!c || c.accepted || c.caller === other.phone.id || c.until <= now) return
    const a = listener.forest ?? listener.point,
      b = other.forest ?? other.point
    if (a.sheltered === b.sheltered && Math.hypot(a.x - b.x, a.z - b.z) <= 3) return true
  }
  function summary(room) {
    const online = [...nearby.values()].filter((p) => p.room === room.id).length
    return { id: room.id, name: room.name, private: room.private, online, capacity }
  }
  function enter(room, player, sid, point) {
    const now = Date.now()
    const old = nearby.get(player)
    if (old?.room !== room.id && summary(room).online >= capacity) return false
    if (room.id !== 'village') room.expires = now + 1800000
    const phone =
      old?.room === room.id && old.sid === sid
        ? old.phone
        : {
            id: token(),
            name: db.prepare('SELECT name FROM players WHERE id=?').get(player).name,
            messages: [],
            sent: 0,
            rang: 0,
          }
    nearby.set(player, {
      room: room.id,
      sid,
      point,
      phone,
      positionTime: now,
      until: now + (point ? 6000 : 30000),
    })
    return true
  }
  // Presence is transient. Public IDs are random and never expose VK or database IDs.
  const forget = (sid) => {
    for (const [id, p] of nearby) if (p.sid === sid) nearby.delete(id)
  }
  db.exec(`CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,name TEXT,secret TEXT UNIQUE,data TEXT,rev INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS hunts(room TEXT PRIMARY KEY,epoch TEXT UNIQUE,updated INTEGER);
 CREATE TABLE IF NOT EXISTS game_kills(epoch TEXT,animal TEXT,x REAL,z REAL,winner INTEGER,award INTEGER,PRIMARY KEY(epoch,animal));
 CREATE TABLE IF NOT EXISTS aliases(player INTEGER PRIMARY KEY, nickname TEXT NOT NULL, vkName TEXT);
 CREATE TABLE IF NOT EXISTS vk_accounts(identity TEXT PRIMARY KEY,player INTEGER UNIQUE);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,player INTEGER,expires INTEGER);`)
  return async function api(req, res, next) {
    if (!req.url.startsWith('/api/')) return next?.() ?? undefined
    const send = (status, body = {}) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Loima-Time': String(Date.now()),
      })
      res.end(JSON.stringify(body))
    }
    try {
      if (
        req.method !== 'POST' ||
        req.headers['content-type'] !== 'application/json' ||
        req.headers['x-loima'] !== '1'
      )
        return send(403)
      if (
        !production &&
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      )
        return send(403)
      if (
        production &&
        (req.headers.origin !== 'https://' + req.headers.host ||
          req.headers['x-forwarded-proto'] !== 'https')
      )
        return send(403)
      let size = 0
      const chunks = []
      for await (const chunk of req) {
        size += chunk.length
        if (size > 8192) return send(413)
        chunks.push(chunk)
      }
      const input = JSON.parse(Buffer.concat(chunks).toString())
      const key = production ? '__Host-loima' : 'loima_dev'
      const bearer = req.headers.authorization
      const sid = hash(
        bearer
          ? bearer.replace(/^Bearer /, '')
          : ((req.headers.cookie || '')
              .split('; ')
              .find((v) => v.startsWith(key + '='))
              ?.slice(key.length + 1) ?? ''),
      )
      const cookie = (value) =>
        res.setHeader(
          'Set-Cookie',
          key +
            '=' +
            value +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            (value ? 2592000 : 0) +
            (production ? '; Secure' : ''),
        )
      const action = req.url.slice(5)
      if (action === 'config') {
        const id = process.env.VK_APP_ID
        return send(200, {
          vkAppId: process.env.VK_APP_SECRET && /^[1-9]\d{0,18}$/.test(id ?? '') ? id : null,
        })
      }
      let player = db
        .prepare('SELECT player FROM sessions WHERE token=? AND expires>?')
        .get(sid, Date.now())?.player
      let code, sessionToken
      if (action === 'vk') {
        const identity = verifyLaunch(input.query)
        if (!identity) return send(401)
        player = db.prepare('SELECT player FROM vk_accounts WHERE identity=?').get(identity)?.player
        if (!player) {
          db.exec('BEGIN IMMEDIATE')
          try {
            player = db
              .prepare('INSERT INTO players(name,secret,data) VALUES(?,?,?)')
              .run(
                'Игрок ВК',
                hash(token()),
                JSON.stringify({ trip: null, stag: false }),
              ).lastInsertRowid
            db.prepare('INSERT INTO vk_accounts VALUES(?,?)').run(identity, player)
            db.exec('COMMIT')
          } catch (e) {
            db.exec('ROLLBACK')
            throw e
          }
        }
        sessionToken = token()
        db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
          hash(sessionToken),
          player,
          Date.now() + 86400000,
        )
      }
      if (action === 'register' || action === 'login' || action === 'logout') {
        if (action === 'register') {
          const name = String(input.name ?? '').trim()
          if (!/^[\p{L}\p{N} _-]{2,24}$/u.test(name) || !valid(input.data)) return send(400)
          code = token()
          player = db
            .prepare('INSERT INTO players(name,secret,data) VALUES(?,?,?)')
            .run(name, hash(code), JSON.stringify(input.data)).lastInsertRowid
        } else if (action === 'login') {
          player = db
            .prepare('SELECT id FROM players WHERE secret=?')
            .get(hash(String(input.code)))?.id
          if (!player) return send(401)
        }
        db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(sid, Date.now())
        forget(sid)
        if (action === 'logout') {
          cookie('')
          return send(200)
        }
        const session = token()
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
          hash(session),
          player,
          Date.now() + 2592000000,
        )
        cookie(session)
      }
      if (action === 'rooms') {
        prune(Date.now())
        return send(200, [...rooms.values()].filter((r) => !r.private).map(summary))
      }
      if (!player) return send(401)
      if (action === 'phone') return phone(rooms.get(input.room), player, sid, input, send)
      if (action === 'createRoom' || action === 'joinRoom') {
        prune(Date.now())
        let room = rooms.get(input.room)
        if (action === 'createRoom') {
          const name = typeof input.name === 'string' ? input.name.trim() : ''
          if (!/^[\p{L}\p{N} _-]{2,28}$/u.test(name) || typeof input.private !== 'boolean')
            return send(400)
          if (
            rooms.size >= 200 ||
            [...rooms.values()].filter((r) => r.owner === player).length >= 5
          )
            return send(429)
          room = { id: token(), owner: player, name, private: input.private }
          rooms.set(room.id, room)
        }
        if (!room) return send(404)
        if (!enter(room, player, sid, null)) return send(409)
        return send(200, summary(room))
      }
      if (action === 'identity') {
        const nickname = typeof input.nickname === 'string' ? input.nickname.trim() : ''
        const vkName = input.vkName
        if (!/^[\p{L}\p{N} _-]{2,24}$/u.test(nickname)) return send(400)
        if (
          vkName !== null &&
          (typeof vkName !== 'string' ||
            !/^[\p{L}\p{M} .’'-]{2,64}$/u.test(vkName) ||
            !vkName.trim() ||
            !db.prepare('SELECT 1 FROM vk_accounts WHERE player=?').get(player))
        )
          return send(400)
        const name = vkName || nickname
        db.exec('BEGIN IMMEDIATE')
        try {
          db.prepare('INSERT OR REPLACE INTO aliases VALUES(?,?,?)').run(player, nickname, vkName)
          db.prepare('UPDATE players SET name=? WHERE id=?').run(name, player)
          db.exec('COMMIT')
        } catch (e) {
          db.exec('ROLLBACK')
          throw e
        }
        nearby.delete(player)
        return send(200, { name, nickname, vkName })
      }
      if (action === 'forest' || action === 'harvest') {
        const now = Date.now()
        prune(now)
        const room = rooms.get(input.room)
        if (!room) return send(404)
        const key = hash(room.id)
        const visit = nearby.get(player)
        if (action === 'harvest') {
          if (
            !visit?.forest ||
            visit.sid !== sid ||
            visit.room !== room.id ||
            visit.forest.epoch !== input.epoch ||
            visit.forest.until < now
          )
            return send(403)
          if (typeof input.animal !== 'string' || !Number.isSafeInteger(input.rev)) return send(400)
          db.exec('BEGIN IMMEDIATE')
          try {
            const hit = db
              .prepare('SELECT * FROM game_kills WHERE epoch=? AND animal=?')
              .get(input.epoch, input.animal)
            const account = db.prepare('SELECT data,rev FROM players WHERE id=?').get(player)
            if (!hit || Math.hypot(hit.x - visit.forest.x, hit.z - visit.forest.z) > 3.5) {
              db.exec('ROLLBACK')
              return send(403)
            }
            const pelt = !/^(Crow|Partridge|Grouse):/.test(hit.animal)
            if (hit.winner !== null) {
              db.exec('ROLLBACK')
              if (hit.winner === player && input.rev + 1 === hit.award && account.rev === hit.award)
                return send(200, { rev: hit.award, pelt })
              return send(409)
            }
            if (account.rev !== input.rev) {
              db.exec('ROLLBACK')
              return send(412)
            }
            const data = JSON.parse(account.data)
            const trip = (data.trip ??= { item: 'empty', cans: 0, eaten: 0 })
            trip.meat = (trip.meat ?? 0) + 1
            if (pelt) trip.pelts = (trip.pelts ?? 0) + 1
            if (!valid(data)) {
              db.exec('ROLLBACK')
              return send(400)
            }
            const rev = account.rev + 1
            db.prepare('UPDATE game_kills SET winner=?,award=? WHERE epoch=? AND animal=?').run(
              player,
              rev,
              input.epoch,
              input.animal,
            )
            db.prepare('UPDATE players SET data=?,rev=? WHERE id=?').run(
              JSON.stringify(data),
              rev,
              player,
            )
            db.exec('COMMIT')
            room.kills = undefined
            return send(200, { rev, pelt })
          } catch (e) {
            db.exec('ROLLBACK')
            throw e
          }
        }
        const { x, z, yaw, dead = [], live = [] } = input
        if (
          ![x, z, yaw].every(Number.isFinite) ||
          Math.abs(x) > 120 ||
          z < -120 ||
          z > 290 ||
          !Array.isArray(dead) ||
          !Array.isArray(live) ||
          dead.length > 24 ||
          live.length > 36
        )
          return send(400)
        const previous = db.prepare('SELECT epoch,updated FROM hunts WHERE room=?').get(key)
        // The first visitor after an empty forest starts a fresh epoch. Reject late packets.
        const expired =
          !previous ||
          ![...nearby.values()].some(
            (p) => p.room === room.id && p.forest?.epoch === previous.epoch,
          )
        if (input.epoch && (expired || input.epoch !== previous.epoch)) return send(410)
        if (!enter(room, player, sid, null)) return send(409)
        const epoch = expired ? token() : previous.epoch
        if (expired) {
          if (previous) db.prepare('DELETE FROM game_kills WHERE epoch=?').run(previous.epoch)
          db.prepare(
            'DELETE FROM game_kills WHERE epoch IN (SELECT epoch FROM hunts WHERE updated<?)',
          ).run(now - 1800000)
          db.prepare('DELETE FROM hunts WHERE updated<?').run(now - 1800000)
          room.kills = undefined
          room.encounter = undefined
          room.vehicle = undefined
          room.fires = []
          room.reports = []
          room.reportId = 0
          room.live = new Map()
        }
        if (expired || now - previous.updated > 10000)
          db.prepare('INSERT OR REPLACE INTO hunts VALUES(?,?,?)').run(key, epoch, now)
        const name = db.prepare('SELECT name FROM players WHERE id=?').get(player).name
        const id = visit?.forest?.epoch === epoch ? visit.forest.id : token()
        const until = now + 6000
        const member = nearby.get(player)
        member.until = until
        const previousHunter = visit?.forest?.epoch === epoch ? visit.forest : undefined
        member.forest = {
          x,
          z,
          yaw,
          id,
          name,
          until,
          epoch,
          sheltered: input.sheltered === true,
          shot: previousHunter?.shot ?? 0,
          bites: previousHunter?.bites ?? 0,
          safe: previousHunter?.safe ?? 0,
        }
        const validAnimal = (a) => {
          if (
            !a ||
            typeof a.id !== 'string' ||
            !Number.isFinite(a.x) ||
            !Number.isFinite(a.z) ||
            Math.abs(a.x) > 140 ||
            a.z < -140 ||
            a.z > 300
          )
            return false
          const [kind, index] = a.id.split(':')
          return (
            animalLimits.has(kind) &&
            a.id === kind + ':' + Number(index) &&
            Number.isInteger(+index) &&
            +index >= 0 &&
            +index < animalLimits.get(kind)
          )
        }
        room.live ??= new Map()
        if (input.epoch === epoch) {
          for (const a of dead)
            if (validAnimal(a) && Math.hypot(a.x - x, a.z - z) < 105) {
              db.prepare('INSERT OR IGNORE INTO game_kills(epoch,animal,x,z) VALUES(?,?,?,?)').run(
                epoch,
                a.id,
                a.x,
                a.z,
              )
              room.kills = undefined
              room.live.delete(a.id)
            }
        }
        const kills = (room.kills ??= db
          .prepare(
            'SELECT animal AS id,x,z,winner IS NOT NULL AS taken FROM game_kills WHERE epoch=?',
          )
          .all(epoch))
        const gone = new Set(kills.map((k) => k.id))
        // One nearby observer publishes motion until it stops reporting this animal.
        for (const a of live) {
          if (
            !validAnimal(a) ||
            gone.has(a.id) ||
            !Number.isFinite(a.yaw) ||
            !Number.isFinite(a.y) ||
            Math.abs(a.y) > 60 ||
            Math.hypot(x - a.x, z - a.z) > 45
          )
            continue
          const last = room.live.get(a.id)
          if (!last || last.owner === id || last.until < now)
            room.live.set(a.id, {
              owner: id,
              until: now + 950,
              pose: { id: a.id, x: a.x, y: a.y, z: a.z, yaw: a.yaw },
            })
        }
        const poses = [...room.live.values()]
          .filter(
            (r) => r.owner !== id && r.until > now && Math.hypot(x - r.pose.x, z - r.pose.z) < 42,
          )
          .map((r) => r.pose)
        const hunters = [...nearby.values()]
          .filter((p) => p.forest?.epoch === epoch)
          .map((p) => p.forest)
        const vehicle = transport(room, hunters, member.forest, input, now)
        room.fires ??= []
        room.reportId ??= 0
        const fire = input.fire
        if (
          fire &&
          Number.isFinite(fire.x) &&
          Number.isFinite(fire.z) &&
          Math.hypot(fire.x - x, fire.z - z) < 3.5 &&
          !vehicle.seat &&
          !member.forest.sheltered &&
          !room.fires.some((f) => Math.hypot(f.x - fire.x, f.z - fire.z) < 1.65)
        ) {
          room.fires.push({ x: fire.x, z: fire.z })
          if (room.fires.length > 48) room.fires.shift()
        }
        room.reports = (room.reports ?? []).filter((r) => now - r.time < 1500)
        if (
          input.shot === true &&
          (!input.shotId || !room.reports.some((r) => r.owner === id && r.key === input.shotId))
        ) {
          room.reports.push({ seq: ++room.reportId, owner: id, key: input.shotId, x, z, time: now })
        }
        const reports = room.reports
          .filter(
            (r) => r.owner !== id && r.seq > input.heard && Math.hypot(r.x - x, r.z - z) < 105,
          )
          .map(({ seq, x, z }) => ({ seq, x, z }))
        const players = [...nearby.values()]
          .filter(
            (p) =>
              p.forest?.epoch === epoch &&
              p.sid !== sid &&
              Math.hypot(p.forest.x - x, p.forest.z - z) < 36,
          )
          .map((other) => {
            const { x, z, yaw, name, id } = other.forest
            return { x, z, yaw, name, id, ringing: audiblePhone(member, other, now) }
          })
        const battle = encounter(room, hunters, member.forest, input, kills, now)
        // Kills are append-only for the epoch and each can be claimed once.
        const revision = kills.reduce((n, k) => n + 1 + k.taken, 0)
        return send(200, {
          epoch,
          vehicle,
          voice: voice(member, input, now),
          now,
          fires: room.fires,
          reports,
          heard: room.reportId,
          battle,
          revision,
          kills: input.revision === revision && input.epoch === epoch ? [] : kills,
          poses,
          players,
        })
      }
      if (action === 'nearby') {
        const now = Date.now()
        prune(now)
        if (input.away === true) {
          const member = nearby.get(player)
          if (member?.sid === sid && member.room === input.room) member.point = null
          return send(200, [])
        }
        if (input.leave === true) {
          if (!nearby.get(player)?.forest) forget(sid)
          return send(200, [])
        }
        const { x, z, yaw } = input
        if (![x, z, yaw].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(z)) > 101)
          return send(400)
        const { name } = db.prepare('SELECT name FROM players WHERE id=?').get(player)
        const room = rooms.get(input.room ?? 'village')
        if (!room) return send(404)
        const old = nearby.get(player)
        const id = (old?.room === room.id && old.sid === sid ? old.point?.id : null) ?? token()
        const point = { id, name, x, z, yaw }
        if (!enter(room, player, sid, point)) return send(409)
        const audio = voice(nearby.get(player), input, now)
        const players = [...nearby.values()]
          .filter((p) => p.room === room.id && p.point)
          .map((p) => ({ ...p.point, ringing: audiblePhone(nearby.get(player), p, now) }))
          .filter((p) => p.id !== id && Math.hypot(p.x - x, p.z - z) <= 36)
          .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
          .slice(0, capacity - 1)
        return send(200, input.voice ? { players, voice: audio } : players)
      }
      if (action === 'save') {
        if (!valid(input.data) || !Number.isSafeInteger(input.rev) || player !== input.id)
          return send(400)
        const r = db
          .prepare('UPDATE players SET data=?,rev=rev+1 WHERE id=? AND rev=?')
          .run(JSON.stringify(input.data), player, input.rev)
        if (!r.changes) return send(409)
        return send(200, { rev: input.rev + 1 })
      }
      if (!['register', 'login', 'me', 'vk'].includes(action)) return send(404)
      const row = db.prepare('SELECT id,name,data,rev FROM players WHERE id=?').get(player)
      const alias = db.prepare('SELECT nickname,vkName FROM aliases WHERE player=?').get(player)
      send(200, { ...row, ...alias, data: JSON.parse(row.data), code, sessionToken })
    } catch (e) {
      send(e instanceof SyntaxError ? 400 : 500)
    }
  }
}
if (process.env.LOIMA_DB) {
  const api = profiles(process.env.LOIMA_DB, true)
  createServer((req, res) =>
    api(req, res, () => {
      res.writeHead(404)
      res.end()
    }),
  ).listen(8080)
}
