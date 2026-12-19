'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { categories } from '@/lib/categories'

export function ItemForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const form = new FormData(event.currentTarget)
      const files = form.getAll('photos').filter((file): file is File => file instanceof File && file.size > 0)
      if (files.length > 5) throw new Error('Можно загрузить не более 5 фотографий.')
      const response = await fetch('/api/items', { method: 'POST', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось сохранить находку.')
      router.push('/account?submitted=1')
      router.refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Произошла ошибка.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="form-stack" onSubmit={submit}>
    <label>Название вещи<input name="title" required minLength={2} maxLength={100}/></label>
    <div className="form-grid"><label>Категория<select name="category" required defaultValue=""><option value="" disabled>Выберите категорию</option>{categories.map((x) => <option key={x}>{x}</option>)}</select></label><label>Цвет<input name="color" required maxLength={60}/></label></div>
    <label>Бренд <span className="optional">(необязательно)</span><input name="brand" maxLength={60}/></label>
    <label>Описание и особые приметы<textarea name="description" required minLength={5} maxLength={2000} rows={4}/></label>
    <div className="form-grid"><label>Место обнаружения<input name="location" required maxLength={160}/></label><label>Дата обнаружения<input name="foundDate" type="date" required max={new Date().toISOString().slice(0, 10)}/></label></div>
    <label>Фотографии<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple required/></label>
    <p className="help">До 5 фотографий JPG, PNG или WebP, не более 5 МБ каждая. Публикация появится в каталоге после проверки администратором.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy ? 'Сохраняем…' : 'Отправить на модерацию'}</button>
  </form>
}
