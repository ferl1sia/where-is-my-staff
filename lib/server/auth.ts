import 'server-only'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { db, getUserById, toSafeUser } from './db'
import type { SafeUser } from '@/lib/catalog'

export const SESSION_COOKIE = 'wims_session'
const SESSION_DAYS = 30
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null
  const session = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(hashToken(token)) as
    { user_id: string; expires_at: string } | undefined
  if (!session || Date.parse(session.expires_at) <= Date.now()) return null
  const user = getUserById(session.user_id)
  if (!user || user.is_banned === 1) return null
  return toSafeUser(user)
}

export function createSession(userId: string): { token: string; expiresAt: Date } {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(hashToken(token), userId, expiresAt.toISOString(), new Date().toISOString())
  return { token, expiresAt }
}

export function revokeSession(token: string | undefined) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
}
