import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { setItemStatus } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (user.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })
  const { id } = await context.params
  const body = await request.json()
  const status = body.status
  if (status !== 'approved' && status !== 'rejected') return NextResponse.json({ error: 'Статус должен быть approved или rejected.' }, { status: 400 })
  const item = setItemStatus(id, status)
  return item ? NextResponse.json({ item }) : NextResponse.json({ error: 'Публикация не найдена или уже обработана.' }, { status: 404 })
}
