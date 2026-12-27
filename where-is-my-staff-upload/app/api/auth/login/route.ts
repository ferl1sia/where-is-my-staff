import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getUserForLogin, toSafeUser } from '@/lib/server/db'
import { createSession, SESSION_COOKIE } from '@/lib/server/auth'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = String(body.email ?? '').trim().toLowerCase()
    const password = String(body.password ?? '')
    const user = getUserForLogin(email)
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: 'Неверный email или пароль.' }, { status: 401 })
    }
    if (user.is_banned === 1) {
      return NextResponse.json({ error: 'Этот аккаунт заблокирован администрацией школы.' }, { status: 403 })
    }
    if (process.env.EMAIL_VERIFICATION_REQUIRED !== 'false' && user.email_verified !== 1) {
      return NextResponse.json({ error: 'Сначала подтвердите email. При необходимости запросите новый код.' }, { status: 403 })
    }
    const session = createSession(user.id)
    const response = NextResponse.json({ ok: true, user: toSafeUser(user) })
    response.cookies.set(SESSION_COOKIE, session.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: session.expiresAt })
    return response
  } catch (error) {
    console.error('Ошибка входа:', error)
    return NextResponse.json({ error: 'Не удалось выполнить вход.' }, { status: 500 })
  }
}
