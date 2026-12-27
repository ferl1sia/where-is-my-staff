import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/server/db'

export const runtime = 'nodejs'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  return NextResponse.json(getNotifications(user.id), { headers: { 'Cache-Control': 'no-store' } })
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  try {
    const body = await request.json()
    if (body.all === true) {
      const updated = markAllNotificationsRead(user.id)
      return NextResponse.json({ ok: true, updated })
    }
    const id = typeof body.id === 'string' ? body.id : ''
    if (!id || !markNotificationRead(id, user.id)) return NextResponse.json({ error: 'Уведомление не найдено.' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Не удалось обновить уведомление.' }, { status: 400 })
  }
}
