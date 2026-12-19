import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { randomInt } from 'node:crypto'
import { db, createUser, createVerification, findUnverifiedUser, updateUnverifiedUser } from '@/lib/server/db'
import { sendVerificationCode } from '@/lib/server/email'
import { canResendCode } from '@/lib/server/db'
import { createSession, SESSION_COOKIE } from '@/lib/server/auth'

export const runtime = 'nodejs'
const verificationRequired = () => process.env.EMAIL_VERIFICATION_REQUIRED !== 'false'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const username = String(body.username ?? '').trim()
    const email = String(body.email ?? '').trim().toLowerCase()
    const password = String(body.password ?? '')
    const confirmPassword = String(body.confirmPassword ?? '')
    if (username.length < 2 || username.length > 40) return NextResponse.json({ error: 'Имя пользователя должно содержать от 2 до 40 символов.' }, { status: 400 })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return NextResponse.json({ error: 'Введите корректный email.' }, { status: 400 })
    if (password.length < 8 || password.length > 72) return NextResponse.json({ error: 'Пароль должен содержать от 8 до 72 символов.' }, { status: 400 })
    if (password !== confirmPassword) return NextResponse.json({ error: 'Пароли не совпадают.' }, { status: 400 })

    const existing = findUnverifiedUser(email)
    const anyExisting = db.prepare('SELECT id, email_verified FROM users WHERE email = ?').get(email) as { id: string; email_verified: number } | undefined
    if (anyExisting?.email_verified === 1) return NextResponse.json({ error: 'Аккаунт с таким email уже существует. Войдите в него.' }, { status: 409 })
    const usernameTaken = db.prepare('SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?').get(username, existing?.id ?? '')
    if (usernameTaken) return NextResponse.json({ error: 'Это имя пользователя уже занято.' }, { status: 409 })

    const passwordHash = await bcrypt.hash(password, 12)
    const userId = existing?.id ?? createUser(username, email, passwordHash)
    if (existing) {
      const limit = canResendCode(userId)
      if (!limit.ok) return NextResponse.json({ error: limit.reason === 'wait' ? 'Подождите минуту перед повторной отправкой кода.' : 'Лимит отправки кодов на сегодня исчерпан. Попробуйте позже.' }, { status: 429 })
      updateUnverifiedUser(userId, username, passwordHash)
    }

    if (!verificationRequired()) {
      db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(userId)
      const session = createSession(userId)
      const response = NextResponse.json({ ok: true, verificationRequired: false })
      response.cookies.set(SESSION_COOKIE, session.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: session.expiresAt })
      return response
    }

    const code = String(randomInt(100000, 1_000_000))
    createVerification(userId, code)
    const delivery = await sendVerificationCode(email, username, code)
    return NextResponse.json({ ok: true, verificationRequired: true, delivery, message: delivery === 'development' ? 'Тестовый код выведен в терминал backend.' : 'Код отправлен на email.' })
  } catch (error) {
    console.error('Ошибка регистрации:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Не удалось создать аккаунт.' }, { status: 500 })
  }
}
