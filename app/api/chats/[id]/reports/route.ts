import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { createChatReport } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

const allowedReasons = new Set([
  'Оскорбления или травля',
  'Просьбы сообщить личные данные',
  'Подозрительное поведение',
  'Спам или сообщения не по теме',
  'Другое',
])

export async function POST(request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт, чтобы пожаловаться на чат.' }, { status: 401 })
  const { id } = await context.params
  try {
    const body = await request.json()
    const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
    const details = typeof body.details === 'string' ? body.details.trim() : ''
    if (!allowedReasons.has(reason)) return NextResponse.json({ error: 'Выберите причину жалобы.' }, { status: 400 })
    if (details.length > 1000) return NextResponse.json({ error: 'Пояснение не должно превышать 1000 символов.' }, { status: 400 })
    const created = createChatReport(id, user.id, reason, details)
    if (!created) return NextResponse.json({ error: 'Чат не найден или вы не являетесь его участником.' }, { status: 404 })
    return NextResponse.json({ ok: true, reportId: created.id, alreadyReported: created.alreadyReported }, { status: created.alreadyReported ? 200 : 201 })
  } catch (error) {
    console.error('Ошибка создания жалобы:', error)
    return NextResponse.json({ error: 'Не удалось отправить жалобу. Попробуйте ещё раз.' }, { status: 500 })
  }
}
