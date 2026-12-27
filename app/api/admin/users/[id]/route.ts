import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getAdminUserProfile, recordAdminAction, setUserBanned } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }


export async function GET(_request: Request, context: Context) {
  const admin = await getCurrentUser()
  if (!admin) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })
  const { id } = await context.params
  const profile = getAdminUserProfile(id)
  if (!profile) return NextResponse.json({ error: 'Пользователь не найден.' }, { status: 404 })
  return NextResponse.json({ profile }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function PATCH(request: Request, context: Context) {
  const admin = await getCurrentUser()
  if (!admin) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })
  const { id } = await context.params
  if (id === admin.id) return NextResponse.json({ error: 'Нельзя изменить статус собственного аккаунта.' }, { status: 400 })
  try {
    const body = await request.json()
    if (typeof body.banned !== 'boolean') return NextResponse.json({ error: 'Ожидается поле banned: true или false.' }, { status: 400 })
    const changed = setUserBanned(id, body.banned)
    if (!changed) return NextResponse.json({ error: 'Пользователь не найден или является администратором.' }, { status: 404 })
    recordAdminAction(admin.id, body.banned ? 'ban_user' : 'unban_user', id)
    return NextResponse.json({ ok: true, banned: body.banned })
  } catch {
    return NextResponse.json({ error: 'Не удалось изменить статус аккаунта.' }, { status: 500 })
  }
}
