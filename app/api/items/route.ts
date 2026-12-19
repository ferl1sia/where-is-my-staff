import { NextResponse } from 'next/server'
import { getApprovedItems, createItem } from '@/lib/server/db'
import { getCurrentUser } from '@/lib/server/auth'
import { deletePhotos, savePhotos, validatePhotos } from '@/lib/server/uploads'
import { categories } from '@/lib/categories'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const items = getApprovedItems({ q: url.searchParams.get('q') ?? '', category: url.searchParams.get('category') ?? '', color: url.searchParams.get('color') ?? '' })
  return NextResponse.json({ items })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт, чтобы добавить находку.' }, { status: 401 })
  if (process.env.EMAIL_VERIFICATION_REQUIRED !== 'false' && !user.emailVerified) {
    return NextResponse.json({ error: 'Подтвердите email перед публикацией.' }, { status: 403 })
  }
  let filenames: string[] = []
  try {
    const form = await request.formData()
    const title = String(form.get('title') ?? '').trim()
    const category = String(form.get('category') ?? '').trim()
    const color = String(form.get('color') ?? '').trim()
    const brand = String(form.get('brand') ?? '').trim() || null
    const description = String(form.get('description') ?? '').trim()
    const location = String(form.get('location') ?? '').trim()
    const foundDate = String(form.get('foundDate') ?? '').trim()
    const photos = form.getAll('photos').filter((value): value is File => value instanceof File && value.size > 0)
    if (title.length < 2 || title.length > 100 || !categories.includes(category as (typeof categories)[number]) || !color || color.length > 60 || description.length < 5 || description.length > 2000 || !location || location.length > 160 || !/^\d{4}-\d{2}-\d{2}$/.test(foundDate) || Number.isNaN(Date.parse(`${foundDate}T00:00:00Z`)) || new Date(`${foundDate}T00:00:00Z`).toISOString().slice(0, 10) !== foundDate || foundDate > new Date().toISOString().slice(0, 10)) {
      return NextResponse.json({ error: 'Заполните обязательные поля корректно.' }, { status: 400 })
    }
    if (photos.length === 0) return NextResponse.json({ error: 'Добавьте хотя бы одну фотографию.' }, { status: 400 })
    const photoError = validatePhotos(photos)
    if (photoError) return NextResponse.json({ error: photoError }, { status: 400 })
    filenames = await savePhotos(photos)
    const item = createItem({ title, category, color, brand, description, location, foundDate }, user.id, filenames)
    return NextResponse.json({ item }, { status: 201 })
  } catch (error) {
    await deletePhotos(filenames)
    console.error('Ошибка добавления находки:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Не удалось сохранить находку.' }, { status: 500 })
  }
}
