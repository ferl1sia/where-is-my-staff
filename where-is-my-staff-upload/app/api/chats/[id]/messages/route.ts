import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { addChatMessage, getChatDetail, recordAdminAction } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт, чтобы отправить сообщение.' }, { status: 401 })
  const { id } = await context.params
  const chat = getChatDetail(id)
  if (!chat) return NextResponse.json({ error: 'Чат не найден.' }, { status: 404 })
  const isParticipant = chat.ownerId === user.id || chat.finderId === user.id
  if (!isParticipant && user.role !== 'admin') return NextResponse.json({ error: 'Нет доступа к этой переписке.' }, { status: 403 })
  try {
    const body = await request.json()
    const message = String(body.body ?? '').trim()
    if (message.length < 1 || message.length > 1500) return NextResponse.json({ error: 'Сообщение должно содержать от 1 до 1500 символов.' }, { status: 400 })
    const created = addChatMessage(id, user.id, message)
    if (user.role === 'admin') recordAdminAction(user.id, 'admin_chat_message', id)
    return NextResponse.json({ message: created }, { status: 201 })
  } catch (error) {
    console.error('Ошибка отправки сообщения:', error)
    return NextResponse.json({ error: 'Не удалось отправить сообщение.' }, { status: 500 })
  }
}
