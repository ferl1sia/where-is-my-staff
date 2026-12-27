import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { recordAdminAction, setRequestModeration } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: Context) {
  const admin = await getCurrentUser()
  if (!admin) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })

  const { id } = await context.params
  try {
    const body = await request.json()
    if (body.status !== 'approved' && body.status !== 'rejected') {
      return NextResponse.json({ error: 'Укажите решение: approved или rejected.' }, { status: 400 })
    }
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : ''
    const updated = setRequestModeration(id, body.status, admin.id, note)
    if (!updated) return NextResponse.json({ error: 'Заявка уже обработана или не найдена.' }, { status: 404 })
    recordAdminAction(admin.id, body.status === 'approved' ? 'approve_request' : 'reject_request', id)
    return NextResponse.json({ request: updated })
  } catch {
    return NextResponse.json({ error: 'Не удалось сохранить решение модератора.' }, { status: 500 })
  }
}
