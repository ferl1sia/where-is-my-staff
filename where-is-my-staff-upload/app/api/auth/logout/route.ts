import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { revokeSession, SESSION_COOKIE } from '@/lib/server/auth'

export const runtime = 'nodejs'

export async function POST() {
  const cookieStore = await cookies()
  revokeSession(cookieStore.get(SESSION_COOKIE)?.value)
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 })
  return response
}
