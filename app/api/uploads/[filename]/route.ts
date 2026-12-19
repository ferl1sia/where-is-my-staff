import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { uploadFilePath } from '@/lib/server/uploads'

export const runtime = 'nodejs'
type Context = { params: Promise<{ filename: string }> }

export async function GET(_request: Request, context: Context) {
  const { filename } = await context.params
  const filePath = uploadFilePath(filename)
  if (!filePath) return NextResponse.json({ error: 'Файл не найден.' }, { status: 404 })
  try {
    const file = await readFile(filePath)
    const contentType = filename.endsWith('.png') ? 'image/png' : filename.endsWith('.webp') ? 'image/webp' : 'image/jpeg'
    return new NextResponse(new Uint8Array(file), { headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } })
  } catch {
    return NextResponse.json({ error: 'Файл не найден.' }, { status: 404 })
  }
}
