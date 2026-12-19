'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import type { PublicItem } from '@/lib/catalog'
import { categories } from '@/lib/categories'

export function ItemEditForm({ item }: { item: PublicItem }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const form = new FormData(event.currentTarget)
      const response = await fetch(`/api/items/${item.id}`, { method: 'PATCH', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось обновить публикацию.')
      router.push('/account?updated=1'); router.refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  return <form className="form-stack" onSubmit={submit}>
    <label>Название вещи<input name="title" required minLength={2} maxLength={100} defaultValue={item.title}/></label>
    <div className="form-grid"><label>Категория<select name="category" required defaultValue={item.category}>{categories.map((x) => <option key={x}>{x}</option>)}</select></label><label>Цвет<input name="color" required defaultValue={item.color}/></label></div>
    <label>Бренд <span className="optional">(необязательно)</span><input name="brand" defaultValue={item.brand ?? ''}/></label>
    <label>Описание и особые приметы<textarea name="description" required minLength={5} maxLength={2000} rows={4} defaultValue={item.description}/></label>
    <div className="form-grid"><label>Место обнаружения<input name="location" required defaultValue={item.location}/></label><label>Дата обнаружения<input name="foundDate" type="date" required defaultValue={item.foundDate}/></label></div>
    {item.imageUrls.length > 0 && <div><p className="help">Текущие фотографии</p><div className="preview-grid">{item.imageUrls.map((url) => <div key={url}><img src={url} alt="Текущая фотография"/></div>)}</div></div>}
    <label>Заменить фотографии <span className="optional">(необязательно)</span><input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple/></label>
    <p className="help">При замене загрузите до 5 фотографий. Любое изменение отправляет публикацию на повторную модерацию.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить и отправить на модерацию'}</button>
  </form>
}
