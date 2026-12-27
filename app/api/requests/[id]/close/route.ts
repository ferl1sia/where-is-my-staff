import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { closeLostRequest } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function POST(_request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 })
  const { id } = await context.params
  const updated = closeLostRequest(id, user.id)
  if (!updated) return NextResponse.json({ error: 'Заявка не найдена, уже закрыта или принадлежит другому пользователю.' }, { status: 404 })
  return NextResponse.json({ request: updated })
}
