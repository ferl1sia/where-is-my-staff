import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getCurrentUser } from '@/lib/server/auth'
import { db } from '@/lib/server/db'

export const runtime = 'nodejs'
type Context = { params: Promise<{ filename: string }> }

const mimeTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export async function GET(_request: Request, context: Context) {
  const { filename } = await context.params
  const match = /^([a-f0-9-]{36})\.(jpg|png|webp)$/.exec(filename)
  if (!match) return new NextResponse('Not found', { status: 404 })

  const photoUrl = `/api/uploads/${filename}`
  const requestRecord = db.prepare('SELECT owner_id, moderation_status FROM lost_requests WHERE photo_url = ?').get(photoUrl) as
    { owner_id: string; moderation_status: string } | undefined
  if (!requestRecord) return new NextResponse('Not found', { status: 404 })
  if (requestRecord.moderation_status !== 'approved') {
    const user = await getCurrentUser()
    if (!user || (user.id !== requestRecord.owner_id && user.role !== 'admin')) {
      return new NextResponse('Not found', { status: 404 })
    }
  }

  const uploadsDirectory = path.resolve(process.cwd(), 'data', 'uploads')
  const filePath = path.resolve(uploadsDirectory, filename)
  if (!filePath.startsWith(`${uploadsDirectory}${path.sep}`)) return new NextResponse('Not found', { status: 404 })

  try {
    const bytes = await readFile(filePath)
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': mimeTypes[match[2]],
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': requestRecord.moderation_status === 'approved' ? 'public, max-age=31536000, immutable' : 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new NextResponse('Not found', { status: 404 })
  }
}
