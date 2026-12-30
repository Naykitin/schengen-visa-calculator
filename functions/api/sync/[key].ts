// Cloudflare Pages Function: /api/sync/:key
// Stores synchronized vaults in Cloudflare D1. Current clients send data already encrypted and use an id
// derived from the sync key, so nothing here can be read. Only pages of this site may call it (no CORS).

interface Env {
  DB: D1Database
}

const MAX_BODY_BYTES = 512 * 1024
const NEW_VAULTS_PER_DAY = 20
const REQUESTS_PER_MINUTE = 120
const DAY = 86400000

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

let tablesEnsured = false

async function ensureTables(db: D1Database): Promise<void> {
  if (tablesEnsured) return
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS vaults (sync_key TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS rate_limits (id TEXT PRIMARY KEY, day INTEGER NOT NULL, count INTEGER NOT NULL)'),
  ])
  tablesEnsured = true
}

// Per server instance, so only a first barrier against floods
const recent = new Map<string, number>()
let recentMinute = 0

function isFlooding(ip: string): boolean {
  const minute = Math.floor(Date.now() / 60000)
  if (minute !== recentMinute) {
    recent.clear()
    recentMinute = minute
  }
  const count = (recent.get(ip) ?? 0) + 1
  recent.set(ip, count)
  return count > REQUESTS_PER_MINUTE
}

/** Counts new vaults per visitor and day. The address is stored only as a hash and removed the next day */
async function mayCreateVault(db: D1Database, ip: string): Promise<boolean> {
  const day = Math.floor(Date.now() / DAY)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${ip}`))
  const id = Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')
  const [, counted] = await db.batch<{ count: number }>([
    db.prepare('DELETE FROM rate_limits WHERE day < ?').bind(day),
    db
      .prepare('INSERT INTO rate_limits (id, day, count) VALUES (?, ?, 1) ON CONFLICT(id) DO UPDATE SET count = count + 1 RETURNING count')
      .bind(id, day),
  ])
  return (counted.results[0]?.count ?? 1) <= NEW_VAULTS_PER_DAY
}

/** Shared checks; details of a failure go to the log, not to the visitor */
function handler(run: (db: D1Database, key: string, request: Request, ip: string) => Promise<Response>): PagesFunction<Env> {
  return async ({ params, request, env }) => {
    const key = params.key
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{10,64}$/.test(key)) return json(400, { error: 'Invalid sync key format' })
    if (!env.DB) return json(500, { error: 'Storage is not configured' })
    const ip = request.headers.get('CF-Connecting-IP') ?? 'local'
    if (isFlooding(ip)) return json(429, { error: 'Too many requests' })
    try {
      await ensureTables(env.DB)
      return await run(env.DB, key, request, ip)
    } catch (err) {
      console.error('Sync request failed:', err)
      return json(500, { error: 'Storage error' })
    }
  }
}

const readVault = (db: D1Database, key: string) =>
  db.prepare('SELECT payload, updated_at FROM vaults WHERE sync_key = ?').bind(key).first<{ payload: string; updated_at: number }>()

export const onRequestGet = handler(async (db, key) => {
  const row = await readVault(db, key)
  if (!row) return json(404, { error: 'Vault not found' })
  return json(200, { payload: JSON.parse(row.payload), updatedAt: row.updated_at })
})

export const onRequestPost = handler(async (db, key, request, ip) => {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return json(413, { error: 'Payload is too large' })
  const body = await request.arrayBuffer()
  if (body.byteLength > MAX_BODY_BYTES) return json(413, { error: 'Payload is too large' })

  let input: { payload?: unknown; updatedAt?: unknown; baseUpdatedAt?: unknown } | null
  try {
    input = JSON.parse(new TextDecoder().decode(body))
  } catch {
    return json(400, { error: 'Invalid JSON' })
  }
  const { payload, updatedAt, baseUpdatedAt } = input ?? {}
  if (!payload || typeof payload !== 'object' || !Number.isSafeInteger(updatedAt)) return json(400, { error: 'Invalid payload' })
  const text = JSON.stringify(payload)

  const existing = await readVault(db, key)
  // Versions before the merge sent no base: for them the later time wins
  const base = baseUpdatedAt === undefined ? (existing?.updated_at ?? null) : baseUpdatedAt
  if (baseUpdatedAt === undefined && existing && existing.updated_at > (updatedAt as number)) {
    return json(409, { error: 'Remote version is newer', conflict: true, payload: JSON.parse(existing.payload), updatedAt: existing.updated_at })
  }
  if (base !== (existing?.updated_at ?? null)) return json(409, { error: 'Version changed', conflict: true })
  if (!existing && !(await mayCreateVault(db, ip))) return json(429, { error: 'Too many new vaults' })

  // Compare and swap: another device may have written since the read above
  const statement = existing
    ? db.prepare('UPDATE vaults SET payload = ?, updated_at = ? WHERE sync_key = ? AND updated_at = ?').bind(text, updatedAt, key, base)
    : db
        .prepare('INSERT INTO vaults (sync_key, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(sync_key) DO NOTHING')
        .bind(key, text, updatedAt)
  const written = (await statement.run()).meta.changes > 0
  return written ? json(200, { success: true, updatedAt }) : json(409, { error: 'Version changed', conflict: true })
})

export const onRequestDelete = handler(async (db, key) => {
  await db.prepare('DELETE FROM vaults WHERE sync_key = ?').bind(key).run()
  return json(200, { success: true })
})
