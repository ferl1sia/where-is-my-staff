'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import type { PublicItem } from '@/lib/catalog'
import { ItemEditForm } from '@/components/item-edit-form'

export default function EditItemPage() {
  const { id } = useParams<{ id: string }>()
  const [item, setItem] = useState<PublicItem | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/me/items', { cache: 'no-store' }).then(async (response) => {
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Войдите в аккаунт.')
      const owned = (data.items as PublicItem[]).find((row) => row.id === id)
      if (!owned) throw new Error('Публикация не найдена или принадлежит другому пользователю.')
      setItem(owned)
    }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Не удалось открыть публикацию.'))
  }, [id])
  return <main className="shell narrow page"><Link href="/account" className="back-link">← В личный кабинет</Link><p className="kicker">РЕДАКТИРОВАНИЕ</p><h1>Изменить находку</h1><p className="page-intro">После сохранения публикация снова попадёт на модерацию.</p><div className="form-surface">{item ? <ItemEditForm item={item}/> : error ? <p className="error">{error} <Link className="inline-link" href="/sign-in">Войти</Link></p> : <p className="help">Загружаем публикацию…</p>}</div></main>
}
