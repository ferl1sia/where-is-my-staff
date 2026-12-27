import 'server-only'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'node:path'
import fs from 'node:fs'
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto'
import type { ChatDetail, ChatMessage, ChatSummary, LostRequest, ModerationStatus, RequestStatus, SafeUser } from '@/lib/catalog'

const databaseUrl = process.env.DATABASE_URL || 'file:./data/dev.db'
const configuredPath = databaseUrl.startsWith('file:') ? databaseUrl.slice(5) : databaseUrl
const databasePath = path.isAbsolute(configuredPath) ? configuredPath : path.resolve(process.cwd(), configuredPath)
fs.mkdirSync(path.dirname(databasePath), { recursive: true })

const globalForDb = globalThis as typeof globalThis & { lostFoundDb?: Database.Database }
export const db = globalForDb.lostFoundDb ?? new Database(databasePath)
if (process.env.NODE_ENV !== 'production') globalForDb.lostFoundDb = db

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
  CREATE TABLE IF NOT EXISTS lost_requests (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    lost_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT,
    moderation_status TEXT NOT NULL DEFAULT 'approved',
    moderation_reviewed_at TEXT,
    moderation_reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    moderation_note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS lost_requests_status_created_idx ON lost_requests(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS lost_requests_owner_idx ON lost_requests(owner_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS request_submissions (
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idempotency_key TEXT NOT NULL,
    request_id TEXT NOT NULL REFERENCES lost_requests(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY(owner_id, idempotency_key)
  );
  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES lost_requests(id) ON DELETE CASCADE,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    finder_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    last_message_at TEXT NOT NULL,
    UNIQUE(request_id, finder_id),
    CHECK (owner_id <> finder_id)
  );
  CREATE INDEX IF NOT EXISTS chats_owner_idx ON chats(owner_id, last_message_at DESC);
  CREATE INDEX IF NOT EXISTS chats_finder_idx ON chats(finder_id, last_message_at DESC);
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS messages_chat_idx ON messages(chat_id, created_at ASC);
  CREATE TABLE IF NOT EXISTS admin_audit (
    id TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    target_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS chat_reports (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
    created_at TEXT NOT NULL,
    reviewed_at TEXT,
    reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    review_note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS chat_reports_status_created_idx ON chat_reports(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS chat_reports_chat_idx ON chat_reports(chat_id, created_at DESC);
  CREATE UNIQUE INDEX IF NOT EXISTS chat_reports_open_unique_idx ON chat_reports(chat_id, reporter_id) WHERE status = 'open';
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('message', 'report', 'request', 'moderation', 'chat')),
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    href TEXT NOT NULL,
    related_id TEXT,
    read_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON notifications(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS notifications_user_unread_idx ON notifications(user_id, read_at);
`)

// Safe schema migrations for databases created by earlier project versions.
const userColumns = db.prepare('PRAGMA table_info(users)').all() as { name: string }[]
if (!userColumns.some((column) => column.name === 'is_banned')) {
  db.exec('ALTER TABLE users ADD COLUMN is_banned INTEGER NOT NULL DEFAULT 0')
}
const requestColumns = db.prepare('PRAGMA table_info(lost_requests)').all() as { name: string }[]
if (!requestColumns.some((column) => column.name === 'photo_url')) db.exec('ALTER TABLE lost_requests ADD COLUMN photo_url TEXT')
if (!requestColumns.some((column) => column.name === 'moderation_status')) db.exec("ALTER TABLE lost_requests ADD COLUMN moderation_status TEXT NOT NULL DEFAULT 'approved'")
if (!requestColumns.some((column) => column.name === 'moderation_reviewed_at')) db.exec('ALTER TABLE lost_requests ADD COLUMN moderation_reviewed_at TEXT')
if (!requestColumns.some((column) => column.name === 'moderation_reviewed_by')) db.exec('ALTER TABLE lost_requests ADD COLUMN moderation_reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL')
if (!requestColumns.some((column) => column.name === 'moderation_note')) db.exec("ALTER TABLE lost_requests ADD COLUMN moderation_note TEXT NOT NULL DEFAULT ''")
db.exec(`CREATE TABLE IF NOT EXISTS request_submissions (
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  request_id TEXT NOT NULL REFERENCES lost_requests(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY(owner_id, idempotency_key)
)`)
db.exec('CREATE INDEX IF NOT EXISTS lost_requests_moderation_created_idx ON lost_requests(moderation_status, created_at ASC)')

// The first administrator is provisioned only through private server environment variables.
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase()
  if (process.env.ADMIN_PASSWORD.length < 8) {
    console.warn('ADMIN_PASSWORD должен содержать не менее 8 символов; администратор не создан.')
  } else {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined
    if (existing) {
      db.prepare("UPDATE users SET role = 'admin', email_verified = 1 WHERE id = ?").run(existing.id)
    } else {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, role, email_verified, created_at, is_banned)
        VALUES (?, ?, ?, ?, 'admin', 1, ?, 0)`)
        .run(randomUUID(), 'Администратор', email, bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12), new Date().toISOString())
    }
  }
}

const nowIso = () => new Date().toISOString()

function createNotification(userId: string, type: 'message' | 'report' | 'request' | 'moderation' | 'chat', title: string, body: string, href: string, relatedId?: string) {
  db.prepare(`INSERT INTO notifications (id, user_id, type, title, body, href, related_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(randomUUID(), userId, type, title, body.slice(0, 240), href, relatedId ?? null, nowIso())
}

function notifyAdmins(type: 'report' | 'request' | 'chat', title: string, body: string, href: string, relatedId: string) {
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND is_banned = 0").all() as { id: string }[]
  for (const admin of admins) createNotification(admin.id, type, title, body, href, relatedId)
}

// Local-only demo accounts are convenient for school project evaluation. Never seed them in production.
if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_DATA !== 'false') {
  const seedUser = (username: string, email: string, password: string, role: 'user' | 'admin') => {
    const normalizedEmail = email.toLowerCase()
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: string } | undefined
    if (existing) {
      // Keep local demo credentials deterministic so the README and sign-in page stay accurate.
      db.prepare('UPDATE users SET username = ?, password_hash = ?, role = ?, email_verified = 1 WHERE id = ?')
        .run(username, bcrypt.hashSync(password, 10), role, existing.id)
      return existing.id
    }
    const id = randomUUID()
    db.prepare(`INSERT INTO users (id, username, email, password_hash, role, email_verified, created_at, is_banned)
      VALUES (?, ?, ?, ?, ?, 1, ?, 0)`)
      .run(id, username, normalizedEmail, bcrypt.hashSync(password, 10), role, nowIso())
    return id
  }

  const demoAdminId = seedUser('Demo Admin', 'admin@where-is-my-staff.local', 'DemoAdmin!2026', 'admin')
  seedUser('Demo Student', 'student@where-is-my-staff.local', 'DemoUser!2026', 'user')
  const demoStudentWithRequestId = seedUser('Alex Demo', 'alex@where-is-my-staff.local', 'DemoItem!2026', 'user')
  const sampleExists = db.prepare('SELECT id FROM lost_requests WHERE owner_id = ? AND title = ?').get(demoStudentWithRequestId, 'Синий пенал с наклейками') as { id: string } | undefined
  if (sampleExists) db.prepare('UPDATE lost_requests SET photo_url = COALESCE(photo_url, ?) WHERE id = ?').run('/demo-pencil-case.svg', sampleExists.id)
  if (!sampleExists) {
    const today = nowIso().slice(0, 10)
    const id = randomUUID()
    const now = nowIso()
    db.prepare(`INSERT INTO lost_requests (id, title, category, description, location, lost_date, created_at, updated_at, status, owner_id, photo_url, moderation_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, '/demo-pencil-case.svg', 'approved')`)
      .run(id, 'Синий пенал с наклейками', 'Канцелярия и книги', 'Небольшой синий пенал на молнии. На передней стороне несколько наклеек; внутри были ручки и карандаш.', 'Кабинет 204', today, now, now, demoStudentWithRequestId)
  }
  // Keep the variable referenced to make the seeded role explicit in local DBs.
  void demoAdminId
}

type UserRow = { id: string; username: string; email: string; role: 'user' | 'admin'; email_verified: number; is_banned: number }
type RequestRow = {
  id: string; title: string; category: string; description: string; location: string; lost_date: string;
  created_at: string; status: RequestStatus; owner_id: string; owner_name: string; response_count: number;
  photo_url: string | null; moderation_status: ModerationStatus
}

export function toSafeUser(row: UserRow): SafeUser {
  return { id: row.id, username: row.username, email: row.email, role: row.role, emailVerified: row.email_verified === 1 }
}

function mapRequest(row: RequestRow): LostRequest {
  return {
    id: row.id, title: row.title, category: row.category, description: row.description,
    location: row.location, lostDate: row.lost_date, createdAt: row.created_at,
    status: row.status, ownerId: row.owner_id, ownerName: row.owner_name,
    responseCount: Number(row.response_count || 0),
    photoUrl: row.photo_url ?? null,
    moderationStatus: row.moderation_status,
  }
}

const requestSelect = `SELECT r.*, u.username AS owner_name,
  (SELECT COUNT(*) FROM chats c WHERE c.request_id = r.id) AS response_count
  FROM lost_requests r JOIN users u ON u.id = r.owner_id`

export function getOpenRequests(filters: { q?: string; category?: string } = {}): LostRequest[] {
  const q = filters.q?.trim() || ''
  const category = filters.category?.trim() || ''
  const rows = db.prepare(`${requestSelect} WHERE r.status = 'open' AND r.moderation_status = 'approved'
    AND (? = '' OR r.category = ?)
    AND (? = '' OR r.title LIKE ? OR r.description LIKE ? OR r.location LIKE ? OR r.category LIKE ?)
    ORDER BY r.created_at DESC LIMIT 100`).all(category, category, q, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) as RequestRow[]
  return rows.map(mapRequest)
}

export function getRequestById(id: string): LostRequest | null {
  const row = db.prepare(`${requestSelect} WHERE r.id = ?`).get(id) as RequestRow | undefined
  return row ? mapRequest(row) : null
}

export function getUserRequests(userId: string): LostRequest[] {
  return (db.prepare(`${requestSelect} WHERE r.owner_id = ? ORDER BY r.created_at DESC`).all(userId) as RequestRow[]).map(mapRequest)
}

export function getRequestBySubmissionKey(ownerId: string, idempotencyKey: string): LostRequest | null {
  const row = db.prepare(`SELECT r.id FROM request_submissions s JOIN lost_requests r ON r.id = s.request_id
    WHERE s.owner_id = ? AND s.idempotency_key = ?`).get(ownerId, idempotencyKey) as { id: string } | undefined
  return row ? getRequestById(row.id) : null
}

export function createLostRequest(
  input: { title: string; category: string; description: string; location: string; lostDate: string; photoUrl?: string | null },
  ownerId: string,
  idempotencyKey: string,
): { request: LostRequest; created: boolean } {
  return db.transaction(() => {
    const existing = db.prepare('SELECT request_id FROM request_submissions WHERE owner_id = ? AND idempotency_key = ?')
      .get(ownerId, idempotencyKey) as { request_id: string } | undefined
    if (existing) return { request: getRequestById(existing.request_id)!, created: false }

    const id = randomUUID()
    const now = nowIso()
    db.prepare(`INSERT INTO lost_requests (id, title, category, description, location, lost_date, created_at, updated_at, status, owner_id, photo_url, moderation_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, 'pending')`)
      .run(id, input.title, input.category, input.description, input.location, input.lostDate, now, now, ownerId, input.photoUrl ?? null)
    db.prepare('INSERT INTO request_submissions (owner_id, idempotency_key, request_id, created_at) VALUES (?, ?, ?, ?)')
      .run(ownerId, idempotencyKey, id, now)
    notifyAdmins('request', 'Новая заявка на модерацию', input.title, `/admin?tab=requests`, id)
    return { request: getRequestById(id)!, created: true }
  })()
}

export function getAdminPendingRequests(): LostRequest[] {
  const rows = db.prepare(`${requestSelect} WHERE r.moderation_status = 'pending' ORDER BY r.created_at ASC LIMIT 200`).all() as RequestRow[]
  return rows.map(mapRequest)
}

export function setRequestModeration(requestId: string, status: Exclude<ModerationStatus, 'pending'>, adminId: string, note = ''): LostRequest | null {
  const result = db.prepare(`UPDATE lost_requests SET moderation_status = ?, moderation_reviewed_at = ?,
    moderation_reviewed_by = ?, moderation_note = ?, updated_at = ? WHERE id = ? AND moderation_status = 'pending'`)
    .run(status, nowIso(), adminId, note.slice(0, 500), nowIso(), requestId)
  if (result.changes) {
    const request = getRequestById(requestId)
    if (request) createNotification(request.ownerId, 'moderation', status === 'approved' ? 'Заявка опубликована' : 'Заявка отклонена', status === 'approved' ? `«${request.title}» появилась в общем поиске.` : `Заявка «${request.title}» не прошла проверку.`, `/requests/${request.id}`, request.id)
    return request
  }
  return null
}

export function closeLostRequest(id: string, ownerId: string): LostRequest | null {
  const result = db.prepare(`UPDATE lost_requests SET status = 'closed', updated_at = ? WHERE id = ? AND owner_id = ? AND status = 'open'`)
    .run(nowIso(), id, ownerId)
  return result.changes ? getRequestById(id) : null
}

export function createOrGetChat(requestId: string, finderId: string): { id: string; created: boolean } | null {
  return db.transaction(() => {
    const request = db.prepare('SELECT id, owner_id, status, moderation_status FROM lost_requests WHERE id = ?').get(requestId) as { id: string; owner_id: string; status: RequestStatus; moderation_status: ModerationStatus } | undefined
    if (!request || request.owner_id === finderId) return null
    const existing = db.prepare('SELECT id FROM chats WHERE request_id = ? AND finder_id = ?').get(requestId, finderId) as { id: string } | undefined
    if (existing) return { id: existing.id, created: false }
    if (request.status !== 'open' || request.moderation_status !== 'approved') return null
    const id = randomUUID()
    const now = nowIso()
    db.prepare(`INSERT INTO chats (id, request_id, owner_id, finder_id, created_at, last_message_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(id, requestId, request.owner_id, finderId, now, now)
    const requestTitle = (db.prepare('SELECT title FROM lost_requests WHERE id = ?').get(requestId) as { title: string }).title
    const finderName = (db.prepare('SELECT username FROM users WHERE id = ?').get(finderId) as { username: string }).username
    createNotification(request.owner_id, 'chat', 'Новый отклик на заявку', `${finderName} откликнулся на «${requestTitle}».`, `/messages/${id}`, id)
    notifyAdmins('chat', 'Создан новый чат', `Заявка: ${requestTitle}`, `/messages/${id}`, id)
    return { id, created: true }
  })()
}

export function getUserChats(userId: string): ChatSummary[] {
  const rows = db.prepare(`SELECT c.id, c.request_id, r.title AS request_title, r.status AS request_status,
    c.created_at, c.last_message_at,
    CASE WHEN c.owner_id = ? THEN c.finder_id ELSE c.owner_id END AS participant_id,
    CASE WHEN c.owner_id = ? THEN finder.username ELSE owner.username END AS participant_name,
    COALESCE((SELECT m.body FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1), 'Чат создан — можно написать первым') AS last_message
    FROM chats c JOIN lost_requests r ON r.id = c.request_id
    JOIN users owner ON owner.id = c.owner_id JOIN users finder ON finder.id = c.finder_id
    WHERE c.owner_id = ? OR c.finder_id = ? ORDER BY c.last_message_at DESC`).all(userId, userId, userId, userId) as {
      id: string; request_id: string; request_title: string; request_status: RequestStatus; created_at: string;
      last_message_at: string; participant_id: string; participant_name: string; last_message: string
    }[]
  return rows.map((row) => ({
    id: row.id, requestId: row.request_id, requestTitle: row.request_title, requestStatus: row.request_status,
    createdAt: row.created_at, lastMessageAt: row.last_message_at, participantId: row.participant_id,
    participantName: row.participant_name, lastMessage: row.last_message,
  }))
}

export function getAdminChats(): ChatSummary[] {
  const rows = db.prepare(`SELECT c.id, c.request_id, r.title AS request_title, r.status AS request_status,
    c.created_at, c.last_message_at, f.id AS participant_id, f.username AS participant_name,
    COALESCE((SELECT m.body FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1), 'Чат создан — сообщений пока нет') AS last_message
    FROM chats c JOIN lost_requests r ON r.id = c.request_id JOIN users f ON f.id = c.finder_id
    ORDER BY c.last_message_at DESC LIMIT 200`).all() as {
      id: string; request_id: string; request_title: string; request_status: RequestStatus; created_at: string;
      last_message_at: string; participant_id: string; participant_name: string; last_message: string
    }[]
  return rows.map((row) => ({
    id: row.id, requestId: row.request_id, requestTitle: row.request_title, requestStatus: row.request_status,
    createdAt: row.created_at, lastMessageAt: row.last_message_at, participantId: row.participant_id,
    participantName: row.participant_name, lastMessage: row.last_message,
  }))
}

export function getChatDetail(chatId: string): ChatDetail | null {
  const row = db.prepare(`SELECT c.id, c.request_id, c.created_at, c.owner_id, c.finder_id,
    r.title AS request_title, r.status AS request_status, r.location AS request_location,
    owner.username AS owner_name, finder.username AS finder_name
    FROM chats c JOIN lost_requests r ON r.id = c.request_id
    JOIN users owner ON owner.id = c.owner_id JOIN users finder ON finder.id = c.finder_id
    WHERE c.id = ?`).get(chatId) as {
      id: string; request_id: string; created_at: string; owner_id: string; finder_id: string;
      request_title: string; request_status: RequestStatus; request_location: string; owner_name: string; finder_name: string
    } | undefined
  if (!row) return null
  return {
    id: row.id, requestId: row.request_id, createdAt: row.created_at,
    requestTitle: row.request_title, requestStatus: row.request_status, requestLocation: row.request_location,
    ownerId: row.owner_id, ownerName: row.owner_name, finderId: row.finder_id, finderName: row.finder_name,
  }
}

export function getChatAdminParticipants(chatId: string) {
  return db.prepare(`SELECT u.id, u.username, u.email, u.role, u.is_banned AS isBanned, u.created_at AS createdAt
    FROM chats c JOIN users u ON u.id IN (c.owner_id, c.finder_id) WHERE c.id = ? ORDER BY CASE WHEN u.id = c.owner_id THEN 0 ELSE 1 END`)
    .all(chatId) as { id: string; username: string; email: string; role: 'user' | 'admin'; isBanned: number; createdAt: string }[]
}

export function getAdminUserProfile(userId: string) {
  const user = db.prepare(`SELECT id, username, email, role, is_banned AS isBanned, created_at AS createdAt, email_verified AS emailVerified
    FROM users WHERE id = ?`).get(userId) as { id: string; username: string; email: string; role: 'user' | 'admin'; isBanned: number; createdAt: string; emailVerified: number } | undefined
  if (!user) return null
  const requests = getUserRequests(userId)
  const chats = db.prepare(`SELECT c.id, r.title AS requestTitle, c.last_message_at AS lastMessageAt,
    CASE WHEN c.owner_id = ? THEN finder.username ELSE owner.username END AS otherName
    FROM chats c JOIN lost_requests r ON r.id = c.request_id JOIN users owner ON owner.id = c.owner_id JOIN users finder ON finder.id = c.finder_id
    WHERE c.owner_id = ? OR c.finder_id = ? ORDER BY c.last_message_at DESC LIMIT 50`).all(userId, userId, userId) as { id: string; requestTitle: string; lastMessageAt: string; otherName: string }[]
  return { ...user, emailVerified: user.emailVerified === 1, requests, chats }
}

export function getChatMessages(chatId: string): ChatMessage[] {
  const rows = db.prepare(`SELECT m.id, m.chat_id, m.sender_id, m.body, m.created_at, u.username AS sender_name, u.role AS sender_role
    FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.chat_id = ? ORDER BY m.created_at ASC LIMIT 500`).all(chatId) as {
      id: string; chat_id: string; sender_id: string; body: string; created_at: string; sender_name: string; sender_role: 'user' | 'admin'
    }[]
  return rows.map((row) => ({ id: row.id, chatId: row.chat_id, senderId: row.sender_id, senderName: row.sender_name, senderRole: row.sender_role, body: row.body, createdAt: row.created_at }))
}

export function addChatMessage(chatId: string, senderId: string, body: string): ChatMessage {
  const id = randomUUID()
  const now = nowIso()
  db.transaction(() => {
    db.prepare('INSERT INTO messages (id, chat_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run(id, chatId, senderId, body, now)
    db.prepare('UPDATE chats SET last_message_at = ? WHERE id = ?').run(now, chatId)
  })()
  const row = db.prepare(`SELECT m.id, m.chat_id, m.sender_id, m.body, m.created_at, u.username AS sender_name, u.role AS sender_role
    FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?`).get(id) as {
      id: string; chat_id: string; sender_id: string; body: string; created_at: string; sender_name: string; sender_role: 'user' | 'admin'
    }
  const chat = db.prepare('SELECT owner_id, finder_id FROM chats WHERE id = ?').get(chatId) as { owner_id: string; finder_id: string }
  const recipients = [chat.owner_id, chat.finder_id].filter((recipientId) => recipientId !== senderId)
  for (const recipientId of recipients) {
    createNotification(recipientId, 'message', row.sender_role === 'admin' ? 'Сообщение от администрации' : `Новое сообщение от ${row.sender_name}`, body.slice(0, 120), `/messages/${chatId}`, chatId)
  }
  return { id: row.id, chatId: row.chat_id, senderId: row.sender_id, senderName: row.sender_name, senderRole: row.sender_role, body: row.body, createdAt: row.created_at }
}

export type ChatReportStatus = 'open' | 'reviewed' | 'dismissed'

export type AdminChatReport = {
  id: string
  chatId: string
  requestTitle: string
  reporterId: string
  reporterName: string
  reportedName: string
  reason: string
  details: string
  status: ChatReportStatus
  createdAt: string
  reviewedAt: string | null
  reviewNote: string
}

export function createChatReport(chatId: string, reporterId: string, reason: string, details: string): { id: string; alreadyReported: boolean } | null {
  const chat = db.prepare('SELECT id FROM chats WHERE id = ? AND (owner_id = ? OR finder_id = ?)').get(chatId, reporterId, reporterId) as { id: string } | undefined
  if (!chat) return null
  const existing = db.prepare("SELECT id FROM chat_reports WHERE chat_id = ? AND reporter_id = ? AND status = 'open'")
    .get(chatId, reporterId) as { id: string } | undefined
  if (existing) return { id: existing.id, alreadyReported: true }
  const id = randomUUID()
  db.prepare(`INSERT INTO chat_reports (id, chat_id, reporter_id, reason, details, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'open', ?)`).run(id, chatId, reporterId, reason, details, nowIso())
  const title = (db.prepare(`SELECT r.title FROM chats c JOIN lost_requests r ON r.id = c.request_id WHERE c.id = ?`).get(chatId) as { title: string }).title
  notifyAdmins('report', 'Новая жалоба на чат', `${reason}: ${title}`, '/admin?tab=reports', id)
  return { id, alreadyReported: false }
}

export function getAdminReports(): AdminChatReport[] {
  return db.prepare(`SELECT cr.id, cr.chat_id AS chatId, r.title AS requestTitle,
    cr.reporter_id AS reporterId, reporter.username AS reporterName,
    CASE WHEN cr.reporter_id = c.owner_id THEN finder.username ELSE owner.username END AS reportedName,
    cr.reason, cr.details, cr.status, cr.created_at AS createdAt,
    cr.reviewed_at AS reviewedAt, cr.review_note AS reviewNote
    FROM chat_reports cr
    JOIN chats c ON c.id = cr.chat_id
    JOIN lost_requests r ON r.id = c.request_id
    JOIN users reporter ON reporter.id = cr.reporter_id
    JOIN users owner ON owner.id = c.owner_id
    JOIN users finder ON finder.id = c.finder_id
    ORDER BY CASE cr.status WHEN 'open' THEN 0 ELSE 1 END, cr.created_at DESC
    LIMIT 300`).all() as AdminChatReport[]
}

export function updateChatReport(reportId: string, status: Exclude<ChatReportStatus, 'open'>, adminId: string, reviewNote = ''): boolean {
  const report = db.prepare("SELECT reporter_id, chat_id FROM chat_reports WHERE id = ? AND status = 'open'").get(reportId) as { reporter_id: string; chat_id: string } | undefined
  if (!report) return false
  const result = db.prepare(`UPDATE chat_reports SET status = ?, reviewed_at = ?, reviewed_by = ?, review_note = ?
    WHERE id = ? AND status = 'open'`).run(status, nowIso(), adminId, reviewNote, reportId)
  if (result.changes) createNotification(report.reporter_id, 'moderation', 'Жалоба рассмотрена', status === 'reviewed' ? 'Администрация отметила обращение как рассмотренное.' : 'Администрация отклонила обращение.', `/messages/${report.chat_id}`, reportId)
  return result.changes > 0
}

export function recordAdminAction(adminId: string, action: string, targetId: string) {
  db.prepare('INSERT INTO admin_audit (id, admin_id, action, target_id, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(randomUUID(), adminId, action, targetId, nowIso())
}

export function getAdminUsers() {
  return db.prepare(`SELECT u.id, u.username, u.email, u.role, u.is_banned AS isBanned, u.created_at AS createdAt,
    (SELECT COUNT(*) FROM lost_requests r WHERE r.owner_id = u.id) AS requestCount,
    (SELECT COUNT(*) FROM chats c WHERE c.owner_id = u.id OR c.finder_id = u.id) AS chatCount
    FROM users u ORDER BY u.created_at DESC LIMIT 300`).all() as {
      id: string; username: string; email: string; role: 'user' | 'admin'; isBanned: number; createdAt: string; requestCount: number; chatCount: number
    }[]
}

export function setUserBanned(userId: string, banned: boolean): boolean {
  const result = db.prepare("UPDATE users SET is_banned = ? WHERE id = ? AND role != 'admin'").run(banned ? 1 : 0, userId)
  if (result.changes && banned) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId)
  return result.changes > 0
}

export function getNotifications(userId: string) {
  const notifications = db.prepare(`SELECT id, type, title, body, href, read_at AS readAt, created_at AS createdAt
    FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`).all(userId) as {
      id: string; type: 'message' | 'report' | 'request' | 'moderation' | 'chat'; title: string; body: string; href: string; readAt: string | null; createdAt: string
    }[]
  const unread = (db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL').get(userId) as { count: number }).count
  return { notifications, unread }
}

export function markNotificationRead(notificationId: string, userId: string) {
  return db.prepare('UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?').run(nowIso(), notificationId, userId).changes > 0
}

export function markAllNotificationsRead(userId: string) {
  return db.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(nowIso(), userId).changes
}

export function getAdminStats() {
  return db.prepare(`SELECT
    (SELECT COUNT(*) FROM users WHERE role = 'user') AS users,
    (SELECT COUNT(*) FROM lost_requests WHERE status = 'open' AND moderation_status = 'approved') AS openRequests,
    (SELECT COUNT(*) FROM lost_requests WHERE moderation_status = 'pending') AS pendingRequests,
    (SELECT COUNT(*) FROM lost_requests WHERE status = 'closed') AS closedRequests,
    (SELECT COUNT(*) FROM chats) AS chats,
    (SELECT COUNT(*) FROM messages) AS messages,
    (SELECT COUNT(*) FROM users WHERE is_banned = 1) AS bannedUsers,
    (SELECT COUNT(*) FROM chat_reports WHERE status = 'open') AS openReports`).get() as {
      users: number; openRequests: number; pendingRequests: number; closedRequests: number; chats: number; messages: number; bannedUsers: number; openReports: number
    }
}

export function getUserForLogin(email: string) {
  return db.prepare('SELECT id, username, email, password_hash, role, email_verified, is_banned FROM users WHERE email = ?').get(email) as
    ({ id: string; username: string; email: string; password_hash: string; role: 'user' | 'admin'; email_verified: number; is_banned: number } | undefined)
}

export function getUserById(id: string) {
  return db.prepare('SELECT id, username, email, role, email_verified, is_banned FROM users WHERE id = ?').get(id) as UserRow | undefined
}

export function createUser(username: string, email: string, passwordHash: string) {
  const id = randomUUID()
  db.prepare(`INSERT INTO users (id, username, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`).run(id, username, email, passwordHash, nowIso())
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
  db.transaction(() => {
    db.prepare(`INSERT INTO email_verifications (user_id, code_hash, expires_at, attempts, last_sent_at, created_at)
      VALUES (?, ?, ?, 0, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0,
        last_sent_at = excluded.last_sent_at, created_at = excluded.created_at`)
      .run(userId, codeHash, expires.toISOString(), now.toISOString(), now.toISOString())
    db.prepare('INSERT INTO email_send_log (user_id, created_at) VALUES (?, ?)').run(userId, now.toISOString())
  })()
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
  const submitted = createHmac('sha256', getVerificationSecret()).update(`${userId}:${code}`).digest('hex')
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
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(nowIso())
}
