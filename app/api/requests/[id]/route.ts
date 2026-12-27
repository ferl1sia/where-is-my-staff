import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getRequestById } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  const found = getRequestById(id)
  if (!found) return NextResponse.json({ error: 'Заявка не найдена.' }, { status: 404 })

  if (found.moderationStatus !== 'approved') {
    const user = await getCurrentUser()
    if (!user || (user.id !== found.ownerId && user.role !== 'admin')) {
      return NextResponse.json({ error: 'Заявка ещё не опубликована.' }, { status: 404 })
    }
  }
  return NextResponse.json({ request: found }, { headers: { 'Cache-Control': 'no-store' } })
}
