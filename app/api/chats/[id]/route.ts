import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getChatAdminParticipants, getChatDetail, getChatMessages, recordAdminAction } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function GET(request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  const { id } = await context.params
  const chat = getChatDetail(id)
  if (!chat) return NextResponse.json({ error: 'Чат не найден.' }, { status: 404 })
  const isParticipant = chat.ownerId === user.id || chat.finderId === user.id
  if (!isParticipant && user.role !== 'admin') return NextResponse.json({ error: 'Нет доступа к этой переписке.' }, { status: 403 })
  const isAdminView = user.role === 'admin'
  if (isAdminView && new URL(request.url).searchParams.get('audit') === '1') recordAdminAction(user.id, 'read_chat', id)
  const payload = { chat, messages: getChatMessages(id), viewerId: user.id, isAdminView, participants: isAdminView ? getChatAdminParticipants(id) : [] }
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
}
