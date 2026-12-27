import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { recordAdminAction, updateChatReport } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: Context) {
  const admin = await getCurrentUser()
  if (!admin) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })
  const { id } = await context.params
  try {
    const body = await request.json()
    const status = body.status
    if (status !== 'reviewed' && status !== 'dismissed') {
      return NextResponse.json({ error: 'Некорректный статус жалобы.' }, { status: 400 })
    }
    const reviewNote = typeof body.reviewNote === 'string' ? body.reviewNote.trim().slice(0, 1000) : ''
    const changed = updateChatReport(id, status, admin.id, reviewNote)
    if (!changed) return NextResponse.json({ error: 'Жалоба не найдена или уже рассмотрена.' }, { status: 404 })
    recordAdminAction(admin.id, status === 'reviewed' ? 'review_chat_report' : 'dismiss_chat_report', id)
    return NextResponse.json({ ok: true, status })
  } catch (error) {
    console.error('Ошибка обработки жалобы:', error)
    return NextResponse.json({ error: 'Не удалось обновить жалобу.' }, { status: 500 })
  }
}
