'use client'
import Link from 'next/link'
<<<<<<< HEAD
import { useEffect,useState } from 'react'
import { Plus } from 'lucide-react'
import type { PublicItem } from '@/lib/catalog'
import { readItems,writeItems } from '@/lib/demo-store'
const labels={pending:'На модерации',approved:'Одобрено',rejected:'Отклонено'}
export default function Account(){const [items,setItems]=useState<PublicItem[]>([]);useEffect(()=>setItems(readItems().filter(x=>x.owner==='demo-user')),[]);function remove(id:string){const next=readItems().filter(x=>x.id!==id);writeItems(next);setItems(next.filter(x=>x.owner==='demo-user'))}return <main className="shell page"><div className="page-heading"><div><p className="kicker">ДЕМО-ПРОФИЛЬ</p><h1>Мои находки</h1><p className="page-intro">Локальный список публикаций этого браузера.</p></div><Link className="primary" href="/items/new"><Plus size={18}/> Добавить находку</Link></div><div className="list">{items.length?items.map(item=><article className="list-row" key={item.id}><div><span className="status">{labels[item.status]}</span><h3>{item.title}</h3><p>{item.location} · {new Date(item.createdAt).toLocaleDateString('ru-RU')}</p></div><div className="row-actions"><button onClick={()=>remove(item.id)}>Удалить</button></div></article>):<div className="empty-state"><h2>Пока нет публикаций</h2><p>Добавьте тестовую находку.</p></div>}</div><p className="help top-gap">Авторизация здесь не реализована: этот экран нужен для демонстрации интерфейса.</p></main>}
=======
import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import type { PublicItem } from '@/lib/catalog'

type User = { username: string; email: string; role: 'user' | 'admin' }
const labels = { pending: 'На модерации', approved: 'Одобрено', rejected: 'Отклонено' }

export default function Account() {
  const [user, setUser] = useState<User | null>(null)
  const [items, setItems] = useState<PublicItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  async function load() {
    setLoading(true)
    try {
      const [meResponse, itemsResponse] = await Promise.all([fetch('/api/me', { cache: 'no-store' }), fetch('/api/me/items', { cache: 'no-store' })])
      if (!meResponse.ok || !itemsResponse.ok) throw new Error('Войдите в аккаунт, чтобы открыть личный кабинет.')
      const meData = await meResponse.json(), itemsData = await itemsResponse.json()
      setUser(meData.user); setItems(itemsData.items)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось загрузить публикации.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  async function remove(id: string) {
    if (!window.confirm('Удалить эту публикацию и её фотографии?')) return
    setBusyId(id); setError('')
    try {
      const response = await fetch(`/api/items/${id}`, { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось удалить публикацию.')
      setItems((current) => current.filter((item) => item.id !== id))
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusyId('') }
  }

  return <main className="shell page"><div className="page-heading"><div><p className="kicker">ЛИЧНЫЙ КАБИНЕТ</p><h1>Мои находки</h1><p className="page-intro">{user ? `${user.username} · ${user.email}` : 'Ваши публикации и их статусы.'}</p></div><Link className="primary" href="/items/new"><Plus size={18}/> Добавить находку</Link></div>
    {error && <p className="error top-gap" role="alert">{error} <Link className="inline-link" href="/sign-in">Войти</Link></p>}
    <div className="list top-gap">{loading ? <p className="help">Загружаем публикации…</p> : items.length ? items.map((item) => <article className="list-row" key={item.id}><div><span className="status">{labels[item.status]}</span><h3>{item.title}</h3><p>{item.location} · {new Date(item.createdAt).toLocaleDateString('ru-RU')}</p></div><div className="row-actions">{item.status === 'approved' && <Link href={`/items/${item.id}`}>Открыть</Link>}<Link href={`/items/${item.id}/edit`}><Pencil size={14}/> Изменить</Link><button type="button" disabled={busyId === item.id} onClick={() => remove(item.id)}><Trash2 size={14}/> Удалить</button></div></article>) : !error && <div className="empty-state"><h2>Пока нет публикаций</h2><p>Добавьте находку, чтобы отправить её на модерацию.</p><Link className="primary" href="/items/new">Добавить находку</Link></div>}</div>
  </main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
