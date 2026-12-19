import { NextResponse } from 'next/server'
import { db, verifyUserCode } from '@/lib/server/db'
import { createSession, SESSION_COOKIE } from '@/lib/server/auth'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = String(body.email ?? '').trim().toLowerCase()
    const code = String(body.code ?? '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Введите email и шестизначный код.' }, { status: 400 })
    }
    const user = db.prepare('SELECT id, username, email, role, email_verified FROM users WHERE email = ?').get(email) as
      { id: string; username: string; email: string; role: 'user' | 'admin'; email_verified: number } | undefined
    if (!user || user.email_verified) return NextResponse.json({ error: 'Код недействителен или срок его действия истёк.' }, { status: 400 })
    const result = verifyUserCode(user.id, code)
    if (result !== 'ok') {
      const message = result === 'locked' ? 'Слишком много попыток. Запросите новый код.' : 'Неверный или просроченный код.'
      return NextResponse.json({ error: message }, { status: 400 })
    }
    const session = createSession(user.id)
    const response = NextResponse.json({ ok: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } })
    response.cookies.set(SESSION_COOKIE, session.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: session.expiresAt })
    return response
  } catch (error) {
    console.error('Ошибка подтверждения email:', error)
    return NextResponse.json({ error: 'Не удалось проверить код.' }, { status: 500 })
  }
}
