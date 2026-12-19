'use client'
<<<<<<< HEAD
import {useEffect,useState} from 'react'
import type {PublicItem} from '@/lib/catalog'
import {readItems,writeItems} from '@/lib/demo-store'
export default function AdminPage(){const [items,setItems]=useState<PublicItem[]>([]);useEffect(()=>setItems(readItems()),[]);function update(id:string,status:'approved'|'rejected'){const next=readItems().map(x=>x.id===id?{...x,status}:x);writeItems(next);setItems(next)}function remove(id:string){const next=readItems().filter(x=>x.id!==id);writeItems(next);setItems(next)}return <main className="shell page"><p className="kicker">ДЕМО-РЕЖИМ</p><h1>Модерация</h1><p className="page-intro">Это локальная имитация интерфейса администратора, не защищённая авторизацией. Не использовать в production.</p><div className="list">{items.length?items.map(x=><article className="list-row" key={x.id}><div><span className="status">{{pending:'На модерации',approved:'Одобрено',rejected:'Отклонено'}[x.status]}</span><h3>{x.title}</h3><p>{x.location}</p></div><div className="row-actions"><button onClick={()=>update(x.id,'approved')}>Одобрить</button><button onClick={()=>update(x.id,'rejected')}>Отклонить</button><button onClick={()=>remove(x.id)}>Удалить</button></div></article>):<p>Публикаций нет.</p>}</div></main>}
=======
import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import type { PublicItem } from '@/lib/catalog'

export default function AdminPage() {
  const [items, setItems] = useState<PublicItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/admin/items', { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Недостаточно прав для модерации.')
      setItems(data.items)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось загрузить очередь.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  async function update(id: string, status: 'approved' | 'rejected') {
    setBusyId(id); setError('')
    try {
      const response = await fetch(`/api/admin/items/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось обновить статус.')
      setItems((current) => current.filter((item) => item.id !== id))
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusyId('') }
  }

  return <main className="shell page"><p className="kicker">ПАНЕЛЬ АДМИНИСТРАТОРА</p><h1>Модерация</h1><p className="page-intro">Проверяйте публикации перед тем, как они появятся в общем каталоге.</p>
    {error && <p className="error top-gap" role="alert">{error}</p>}
    <div className="list top-gap">{loading ? <p className="help">Загружаем очередь…</p> : items.length ? items.map((item) => <article className="list-row" key={item.id}><div><span className="status">Ожидает проверки</span><h3>{item.title}</h3><p>{item.category} · {item.color} · {item.location}</p><p>{item.description}</p>{item.imageUrls.length > 0 && <div className="preview-grid">{item.imageUrls.map((url) => <div key={url}><img src={url} alt="Фото находки"/></div>)}</div>}</div><div className="row-actions"><button type="button" disabled={busyId === item.id} onClick={() => update(item.id, 'approved')}><Check size={14}/> Одобрить</button><button type="button" disabled={busyId === item.id} onClick={() => update(item.id, 'rejected')}><X size={14}/> Отклонить</button></div></article>) : !error && <div className="empty-state"><h2>Очередь пуста</h2><p>Новых публикаций на модерацию нет.</p></div>}</div>
  </main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
