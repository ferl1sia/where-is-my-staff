'use client'
import Link from 'next/link'
import { useEffect,useState } from 'react'
import { Plus } from 'lucide-react'
import type { PublicItem } from '@/lib/catalog'
import { readItems,writeItems } from '@/lib/demo-store'
const labels={pending:'На модерации',approved:'Одобрено',rejected:'Отклонено'}
export default function Account(){const [items,setItems]=useState<PublicItem[]>([]);useEffect(()=>setItems(readItems().filter(x=>x.owner==='demo-user')),[]);function remove(id:string){const next=readItems().filter(x=>x.id!==id);writeItems(next);setItems(next.filter(x=>x.owner==='demo-user'))}return <main className="shell page"><div className="page-heading"><div><p className="kicker">ДЕМО-ПРОФИЛЬ</p><h1>Мои находки</h1><p className="page-intro">Локальный список публикаций этого браузера.</p></div><Link className="primary" href="/items/new"><Plus size={18}/> Добавить находку</Link></div><div className="list">{items.length?items.map(item=><article className="list-row" key={item.id}><div><span className="status">{labels[item.status]}</span><h3>{item.title}</h3><p>{item.location} · {new Date(item.createdAt).toLocaleDateString('ru-RU')}</p></div><div className="row-actions"><button onClick={()=>remove(item.id)}>Удалить</button></div></article>):<div className="empty-state"><h2>Пока нет публикаций</h2><p>Добавьте тестовую находку.</p></div>}</div><p className="help top-gap">Авторизация здесь не реализована: этот экран нужен для демонстрации интерфейса.</p></main>}
