import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getUserItems } from '@/lib/server/db'

export const runtime = 'nodejs'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  return NextResponse.json({ items: getUserItems(user.id) })
}
