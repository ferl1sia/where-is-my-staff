import { NextResponse } from 'next/server'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { getOpenRequests, createLostRequest, getRequestBySubmissionKey } from '@/lib/server/db'
import { getCurrentUser } from '@/lib/server/auth'
import { categories } from '@/lib/categories'

export const runtime = 'nodejs'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

type ImageExtension = 'jpg' | 'png' | 'webp'

function getImageExtension(bytes: Buffer, mimeType: string): ImageExtension | null {
  if (mimeType === 'image/jpeg' && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  if (mimeType === 'image/png' && bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png'
  if (mimeType === 'image/webp' && bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  return null
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const requests = getOpenRequests({
    q: url.searchParams.get('q') ?? '',
    category: url.searchParams.get('category') ?? '',
  })
  return NextResponse.json({ requests }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт, чтобы создать заявку.' }, { status: 401 })
  if (process.env.EMAIL_VERIFICATION_REQUIRED === 'true' && !user.emailVerified) {
    return NextResponse.json({ error: 'Подтвердите email перед публикацией.' }, { status: 403 })
  }

  let savedPath = ''
  try {
    const idempotencyKey = request.headers.get('Idempotency-Key')?.trim() || ''
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(idempotencyKey)) {
      return NextResponse.json({ error: 'Не удалось проверить отправку формы. Обновите страницу и попробуйте ещё раз.' }, { status: 400 })
    }

    const formData = await request.formData()
    const title = String(formData.get('title') ?? '').trim()
    const category = String(formData.get('category') ?? '').trim()
    const description = String(formData.get('description') ?? '').trim()
    const location = String(formData.get('location') ?? '').trim()
    const lostDate = String(formData.get('lostDate') ?? '').trim()
    const today = new Date().toISOString().slice(0, 10)
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(lostDate)
      && !Number.isNaN(Date.parse(`${lostDate}T00:00:00Z`))
      && new Date(`${lostDate}T00:00:00Z`).toISOString().slice(0, 10) === lostDate
      && lostDate <= today

    if (title.length < 3 || title.length > 100 || !categories.includes(category as (typeof categories)[number])
      || description.length < 10 || description.length > 1500 || location.length < 3 || location.length > 120 || !validDate) {
      return NextResponse.json({ error: 'Проверьте поля: название, категория, описание, место и дата обязательны.' }, { status: 400 })
    }

    // Return the previous result when the browser retries the same form submission.
    const previous = getRequestBySubmissionKey(user.id, idempotencyKey)
    if (previous) return NextResponse.json({ request: previous, created: false }, { status: 200 })

    let photoUrl: string | null = null
    const photoValue = formData.get('photo')
    const photo = typeof File !== 'undefined' && photoValue instanceof File && photoValue.size > 0 ? photoValue : null
    if (!photo) return NextResponse.json({ error: 'Добавь фотографию вещи — без неё заявку нельзя отправить.' }, { status: 400 })
    if (photo) {
      if (photo.size > MAX_PHOTO_BYTES) {
        return NextResponse.json({ error: 'Фото должно быть не больше 5 МБ.' }, { status: 413 })
      }
      const bytes = Buffer.from(await photo.arrayBuffer())
      const extension = getImageExtension(bytes, photo.type)
      if (!extension) {
        return NextResponse.json({ error: 'Поддерживаются только настоящие изображения JPG, PNG и WEBP.' }, { status: 415 })
      }
      const uploadDirectory = path.join(process.cwd(), 'data', 'uploads')
      await mkdir(uploadDirectory, { recursive: true })
      savedPath = path.join(uploadDirectory, `${randomUUID()}.${extension}`)
      await writeFile(savedPath, bytes, { flag: 'wx' })
      photoUrl = `/api/uploads/${path.basename(savedPath)}`
    }

    const result = createLostRequest({ title, category, description, location, lostDate, photoUrl }, user.id, idempotencyKey)
    if (!result.created && savedPath) {
      await unlink(savedPath).catch(() => undefined)
      savedPath = ''
    }
    return NextResponse.json({ request: result.request, created: result.created }, { status: result.created ? 201 : 200 })
  } catch (error) {
    if (savedPath) await unlink(savedPath).catch(() => undefined)
    console.error('Ошибка создания заявки:', error)
    return NextResponse.json({ error: 'Не удалось сохранить заявку. Попробуйте ещё раз.' }, { status: 500 })
  }
}
