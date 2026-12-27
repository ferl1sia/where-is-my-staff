import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { createOrGetChat } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function POST(_request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт, чтобы откликнуться.' }, { status: 401 })
  const { id } = await context.params
  const chat = createOrGetChat(id, user.id)
  if (!chat) return NextResponse.json({ error: 'Заявка закрыта или вы не можете откликнуться на собственную заявку.' }, { status: 409 })
  return NextResponse.json({ chatId: chat.id, created: chat.created }, { status: chat.created ? 201 : 200 })
}
