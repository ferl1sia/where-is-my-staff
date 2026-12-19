import { NextResponse } from 'next/server'
import { deleteItemRecord, getApprovedItem, getItemById, updateItemRecord } from '@/lib/server/db'
import { getCurrentUser } from '@/lib/server/auth'
import { deletePhotos, savePhotos, validatePhotos } from '@/lib/server/uploads'
import { categories } from '@/lib/categories'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params
  const item = getApprovedItem(id)
  return item ? NextResponse.json({ item }) : NextResponse.json({ error: 'Находка не найдена.' }, { status: 404 })
}

export async function PATCH(request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 })
  const { id } = await context.params
  const current = getItemById(id)
  if (!current) return NextResponse.json({ error: 'Находка не найдена.' }, { status: 404 })
  if (current.owner !== user.id) return NextResponse.json({ error: 'Нельзя редактировать чужую публикацию.' }, { status: 403 })

  let filenames: string[] = []
  let oldPhotos: string[] = []
  try {
    const isMultipart = request.headers.get('content-type')?.includes('multipart/form-data')
    let fields: Record<string, string>
    let photos: File[] = []
    if (isMultipart) {
      const form = await request.formData()
      fields = Object.fromEntries(['title', 'category', 'color', 'brand', 'description', 'location', 'foundDate'].map((key) => [key, String(form.get(key) ?? '')]))
      photos = form.getAll('photos').filter((value): value is File => value instanceof File && value.size > 0)
    } else {
      const body = await request.json()
      fields = Object.fromEntries(['title', 'category', 'color', 'brand', 'description', 'location', 'foundDate'].map((key) => [key, String(body[key] ?? '')]))
    }
    const title = fields.title.trim(), category = fields.category.trim(), color = fields.color.trim()
    const description = fields.description.trim(), location = fields.location.trim(), foundDate = fields.foundDate.trim()
    if (title.length < 2 || title.length > 100 || !categories.includes(category as (typeof categories)[number]) || !color || color.length > 60 || fields.brand.trim().length > 60 || description.length < 5 || description.length > 2000 || !location || location.length > 160 || !/^\d{4}-\d{2}-\d{2}$/.test(foundDate) || Number.isNaN(Date.parse(`${foundDate}T00:00:00Z`)) || new Date(`${foundDate}T00:00:00Z`).toISOString().slice(0, 10) !== foundDate || foundDate > new Date().toISOString().slice(0, 10)) {
      return NextResponse.json({ error: 'Заполните обязательные поля корректно.' }, { status: 400 })
    }
    const photoError = validatePhotos(photos)
    if (photoError) return NextResponse.json({ error: photoError }, { status: 400 })
    if (photos.length) {
      oldPhotos = current.imageUrls.map((url) => decodeURIComponent(url.split('/').pop() ?? ''))
      filenames = await savePhotos(photos)
    }
    const item = updateItemRecord(id, user.id, {
      title, category, color, brand: fields.brand.trim() || null, description, location, foundDate,
    }, photos.length ? filenames : undefined)
    if (!item) {
      await deletePhotos(filenames)
      return NextResponse.json({ error: 'Не удалось обновить публикацию.' }, { status: 409 })
    }
    if (oldPhotos.length) await deletePhotos(oldPhotos)
    return NextResponse.json({ item, message: 'Изменения отправлены на повторную модерацию.' })
  } catch (error) {
    await deletePhotos(filenames)
    console.error('Ошибка редактирования находки:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Не удалось изменить публикацию.' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, context: Context) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 })
  const { id } = await context.params
  const item = getItemById(id)
  if (!item) return NextResponse.json({ error: 'Находка не найдена.' }, { status: 404 })
  if (item.owner !== user.id) return NextResponse.json({ error: 'Нельзя удалить чужую публикацию.' }, { status: 403 })
  const filenames = deleteItemRecord(id)
  await deletePhotos(filenames)
  return NextResponse.json({ ok: true })
}
