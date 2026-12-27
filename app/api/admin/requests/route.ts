import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/server/auth'
import { getAdminPendingRequests } from '@/lib/server/db'

export const runtime = 'nodejs'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Требуется вход в аккаунт.' }, { status: 401 })
  if (user.role !== 'admin') return NextResponse.json({ error: 'Недостаточно прав.' }, { status: 403 })
  return NextResponse.json({ requests: getAdminPendingRequests() }, { headers: { 'Cache-Control': 'no-store' } })
}
