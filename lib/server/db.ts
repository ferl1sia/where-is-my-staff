import 'server-only'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'node:path'
import fs from 'node:fs'
import { randomUUID, createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { PublicItem } from '@/lib/catalog'
import { scoreItem } from '@/lib/search'

const databaseUrl = process.env.DATABASE_URL || 'file:./data/dev.db'
const configuredPath = databaseUrl.startsWith('file:') ? databaseUrl.slice(5) : databaseUrl
const databasePath = path.isAbsolute(configuredPath) ? configuredPath : path.resolve(process.cwd(), configuredPath)
fs.mkdirSync(path.dirname(databasePath), { recursive: true })

const globalForDb = globalThis as typeof globalThis & { wimsDb?: Database.Database }
export const db = globalForDb.wimsDb ?? new Database(databasePath)
if (process.env.NODE_ENV !== 'production') globalForDb.wimsDb = db

db.pragma('foreign_keys = ON')
db.pragma('journal_mode = WAL')
db.pragma('busy_timeout = 5000')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    email_verified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS email_verifications (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_sent_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS email_send_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    color TEXT NOT NULL,
    brand TEXT,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    found_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS items_status_created_idx ON items(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS items_owner_idx ON items(owner_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS item_photos (
    id TEXT PRIMARY KEY,
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );
`)

// The first admin is provisioned only from private server environment variables.
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase()
  if (process.env.ADMIN_PASSWORD.length < 8) {
    console.warn('ADMIN_PASSWORD должен содержать не менее 8 символов; администратор не создан.')
  } else {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined
    if (existing) {
      db.prepare("UPDATE users SET role = 'admin', email_verified = 1 WHERE id = ?").run(existing.id)
    } else {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, role, email_verified, created_at)
        VALUES (?, ?, ?, ?, 'admin', 1, ?)`)
        .run(randomUUID(), 'Администратор', email, bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12), new Date().toISOString())
    }
  }
}

export type SafeUser = { id: string; username: string; email: string; role: 'user' | 'admin'; emailVerified: boolean }
type ItemRow = {
  id: string; title: string; category: string; color: string; brand: string | null;
  description: string; location: string; found_date: string; created_at: string;
  status: 'pending' | 'approved' | 'rejected'; owner_id: string
}

export function toSafeUser(row: { id: string; username: string; email: string; role: 'user' | 'admin'; email_verified: number }): SafeUser {
  return { id: row.id, username: row.username, email: row.email, role: row.role, emailVerified: row.email_verified === 1 }
}

function shapeItem(row: ItemRow, includeOwner = false): PublicItem {
  const photos = db.prepare('SELECT filename FROM item_photos WHERE item_id = ? ORDER BY sort_order').all(row.id) as { filename: string }[]
  return {
    id: row.id, title: row.title, category: row.category, color: row.color, brand: row.brand,
    description: row.description, location: row.location, foundDate: row.found_date,
    createdAt: row.created_at, imageUrls: photos.map((photo) => `/api/uploads/${encodeURIComponent(photo.filename)}`),
    status: row.status, ...(includeOwner ? { owner: row.owner_id } : {}),
  }
}

export function getApprovedItems(filters: { q?: string; category?: string; color?: string } = {}): PublicItem[] {
  const rows = db.prepare("SELECT * FROM items WHERE status = 'approved' ORDER BY created_at DESC").all() as ItemRow[]
  const q = filters.q?.trim() ?? ''
  return rows.map((row) => shapeItem(row)).filter((item) => {
    if (filters.category && filters.category !== 'Все' && item.category !== filters.category) return false
    if (filters.color && !item.color.toLocaleLowerCase().includes(filters.color.toLocaleLowerCase())) return false
    return !q || scoreItem(item, q) > 0
  })
}

export function getApprovedItem(id: string): PublicItem | null {
  const row = db.prepare("SELECT * FROM items WHERE id = ? AND status = 'approved'").get(id) as ItemRow | undefined
  return row ? shapeItem(row) : null
}

export function getItemById(id: string): PublicItem | null {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  return row ? shapeItem(row, true) : null
}

export function getUserItems(userId: string): PublicItem[] {
  return (db.prepare('SELECT * FROM items WHERE owner_id = ? ORDER BY created_at DESC').all(userId) as ItemRow[]).map((row) => shapeItem(row, true))
}

export function getPendingItems(): PublicItem[] {
  return (db.prepare("SELECT * FROM items WHERE status = 'pending' ORDER BY created_at ASC").all() as ItemRow[]).map((row) => shapeItem(row, true))
}

export function createItem(input: Omit<PublicItem, 'id' | 'createdAt' | 'imageUrls' | 'status' | 'owner'>, ownerId: string, filenames: string[]): PublicItem {
  const id = randomUUID()
  const now = new Date().toISOString()
  const insert = db.transaction(() => {
    db.prepare(`INSERT INTO items (id, title, category, color, brand, description, location, found_date, created_at, updated_at, status, owner_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`)
      .run(id, input.title, input.category, input.color, input.brand || null, input.description, input.location, input.foundDate, now, now, ownerId)
    const photoInsert = db.prepare('INSERT INTO item_photos (id, item_id, filename, sort_order) VALUES (?, ?, ?, ?)')
    filenames.forEach((filename, index) => photoInsert.run(randomUUID(), id, filename, index))
  })
  insert()
  return getItemById(id)!
}

export function deleteItemRecord(id: string): string[] {
  const filenames = (db.prepare('SELECT filename FROM item_photos WHERE item_id = ?').all(id) as { filename: string }[]).map((row) => row.filename)
  db.prepare('DELETE FROM items WHERE id = ?').run(id)
  return filenames
}

export function setItemStatus(id: string, status: 'approved' | 'rejected'): PublicItem | null {
  const result = db.prepare('UPDATE items SET status = ?, updated_at = ? WHERE id = ? AND status = \'pending\'').run(status, new Date().toISOString(), id)
  return result.changes ? getItemById(id) : null
}

export function updateItemRecord(id: string, ownerId: string, fields: {
  title: string; category: string; color: string; brand: string | null; description: string; location: string; foundDate: string
}, filenames?: string[]): PublicItem | null {
  const update = db.transaction(() => {
    const result = db.prepare(`UPDATE items SET title = ?, category = ?, color = ?, brand = ?, description = ?, location = ?, found_date = ?,
      status = 'pending', updated_at = ? WHERE id = ? AND owner_id = ?`)
      .run(fields.title, fields.category, fields.color, fields.brand, fields.description, fields.location, fields.foundDate, new Date().toISOString(), id, ownerId)
    if (!result.changes) return false
    if (filenames && filenames.length) {
      db.prepare('DELETE FROM item_photos WHERE item_id = ?').run(id)
      const addPhoto = db.prepare('INSERT INTO item_photos (id, item_id, filename, sort_order) VALUES (?, ?, ?, ?)')
      filenames.forEach((filename, index) => addPhoto.run(randomUUID(), id, filename, index))
    }
    return true
  })
  return update() ? getItemById(id) : null
}

export function getUserForLogin(email: string) {
  return db.prepare('SELECT id, username, email, password_hash, role, email_verified FROM users WHERE email = ?').get(email) as
    ({ id: string; username: string; email: string; password_hash: string; role: 'user' | 'admin'; email_verified: number } | undefined)
}

export function getUserById(id: string) {
  return db.prepare('SELECT id, username, email, role, email_verified FROM users WHERE id = ?').get(id) as
    ({ id: string; username: string; email: string; role: 'user' | 'admin'; email_verified: number } | undefined)
}

export function createUser(username: string, email: string, passwordHash: string) {
  const id = randomUUID()
  db.prepare(`INSERT INTO users (id, username, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`)
    .run(id, username, email, passwordHash, new Date().toISOString())
  return id
}

export function updateUnverifiedUser(id: string, username: string, passwordHash: string) {
  db.prepare('UPDATE users SET username = ?, password_hash = ? WHERE id = ? AND email_verified = 0').run(username, passwordHash, id)
}

function getVerificationSecret() {
  const secret = process.env.AUTH_SECRET
  if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32)) {
    throw new Error('В production необходимо задать AUTH_SECRET длиной не менее 32 символов.')
  }
  return secret || 'development-only-change-this-secret'
}

export function createVerification(userId: string, code: string) {
  const now = new Date()
  const expires = new Date(now.getTime() + 10 * 60 * 1000)
  const secret = getVerificationSecret()
  const codeHash = createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex')
  const tx = db.transaction(() => {
    db.prepare(`INSERT INTO email_verifications (user_id, code_hash, expires_at, attempts, last_sent_at, created_at)
      VALUES (?, ?, ?, 0, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0,
        last_sent_at = excluded.last_sent_at, created_at = excluded.created_at`)
      .run(userId, codeHash, expires.toISOString(), now.toISOString(), now.toISOString())
    db.prepare('INSERT INTO email_send_log (user_id, created_at) VALUES (?, ?)').run(userId, now.toISOString())
  })
  tx()
}

export function verifyUserCode(userId: string, code: string): 'ok' | 'invalid' | 'expired' | 'locked' {
  const row = db.prepare('SELECT code_hash, expires_at, attempts FROM email_verifications WHERE user_id = ?').get(userId) as
    { code_hash: string; expires_at: string; attempts: number } | undefined
  if (!row) return 'expired'
  if (row.attempts >= 5) return 'locked'
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM email_verifications WHERE user_id = ?').run(userId)
    return 'expired'
  }
  const secret = getVerificationSecret()
  const submitted = createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex')
  const a = Buffer.from(submitted, 'hex'), b = Buffer.from(row.code_hash, 'hex')
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    db.prepare('UPDATE email_verifications SET attempts = attempts + 1 WHERE user_id = ?').run(userId)
    return row.attempts + 1 >= 5 ? 'locked' : 'invalid'
  }
  db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(userId)
  db.prepare('DELETE FROM email_verifications WHERE user_id = ?').run(userId)
  return 'ok'
}

export function findUnverifiedUser(email: string) {
  return db.prepare('SELECT id, username, email, email_verified FROM users WHERE email = ?').get(email) as
    ({ id: string; username: string; email: string; email_verified: number } | undefined)
}

export function canResendCode(userId: string): { ok: boolean; reason?: 'wait' | 'limit' } {
  const verification = db.prepare('SELECT last_sent_at FROM email_verifications WHERE user_id = ?').get(userId) as { last_sent_at: string } | undefined
  if (verification && Date.now() - Date.parse(verification.last_sent_at) < 60_000) return { ok: false, reason: 'wait' }
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const count = (db.prepare('SELECT COUNT(*) AS count FROM email_send_log WHERE user_id = ? AND created_at >= ?').get(userId, since) as { count: number }).count
  if (count >= 5) return { ok: false, reason: 'limit' }
  return { ok: true }
}

export function cleanOldSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString())
}
