import { NextResponse } from 'next/server'
import { randomInt } from 'node:crypto'
import { canResendCode, createVerification, findUnverifiedUser } from '@/lib/server/db'
import { sendVerificationCode } from '@/lib/server/email'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = String(body.email ?? '').trim().toLowerCase()
    const user = findUnverifiedUser(email)
    if (!user || user.email_verified) return NextResponse.json({ ok: true, message: 'Если аккаунт ожидает подтверждения, новый код будет отправлен.' })
    const limit = canResendCode(user.id)
    if (!limit.ok) return NextResponse.json({ error: limit.reason === 'wait' ? 'Повторно запросить код можно через минуту.' : 'Достигнут лимит отправок. Попробуйте позже.' }, { status: 429 })
    const code = String(randomInt(100000, 1_000_000))
    createVerification(user.id, code)
    const delivery = await sendVerificationCode(user.email, user.username, code)
    return NextResponse.json({ ok: true, delivery, message: delivery === 'development' ? 'Тестовый код выведен в терминал backend.' : 'Новый код отправлен.' })
  } catch (error) {
    console.error('Ошибка повторной отправки кода:', error)
    return NextResponse.json({ error: 'Не удалось отправить новый код.' }, { status: 500 })
  }
}
