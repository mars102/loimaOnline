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
  function summary(room) {
    const online = [...nearby.values()].filter((p) => p.room === room.id).length
    return { id: room.id, name: room.name, private: room.private, online, capacity }
  }
  function enter(room, player, sid, point) {
    const now = Date.now()
    const old = nearby.get(player)
    if (old?.room !== room.id && summary(room).online >= capacity) return false
    if (room.id !== 'village') room.expires = now + 1800000
    nearby.set(player, { room: room.id, sid, point, until: now + (point ? 5000 : 30000) })
    return true
  }
  // Presence is transient. Public IDs are random and never expose VK or database IDs.
  const forget = (sid) => {
    for (const [id, p] of nearby) if (p.sid === sid) nearby.delete(id)
  }
  db.exec(`CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,name TEXT,secret TEXT UNIQUE,data TEXT,rev INTEGER DEFAULT 0);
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
      if (action === 'nearby') {
        const now = Date.now()
        prune(now)
        if (input.leave === true) {
          forget(sid)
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
        return send(
          200,
          [...nearby.values()]
            .filter((p) => p.room === room.id && p.point)
            .map((p) => p.point)
            .filter((p) => p.id !== id && Math.hypot(p.x - x, p.z - z) <= 36)
            .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
            .slice(0, capacity - 1),
        )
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
