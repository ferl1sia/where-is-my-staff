<<<<<<< HEAD
'use client'
import Link from 'next/link'
import { useEffect,useState } from 'react'
import { useParams } from 'next/navigation'
import { ArrowLeft,MapPin } from 'lucide-react'
import type { PublicItem } from '@/lib/catalog'
import { readItems } from '@/lib/demo-store'
export default function ItemPage(){ const params=useParams<{id:string}>(); const [item,setItem]=useState<PublicItem|null>(null); useEffect(()=>setItem(readItems().find(x=>x.id===params.id&&x.status==='approved')??null),[params.id]); if(!item)return <main className="shell page"><Link className="back-link" href="/"> <ArrowLeft size={17}/> В каталог</Link><h1>Вещь не найдена</h1><p>В демонстрационном каталоге нет такой опубликованной вещи.</p></main>; return <main className="shell page"><Link className="back-link" href="/"><ArrowLeft size={17}/> В каталог</Link><div className="detail-layout"><div className="gallery">{item.imageUrls?.length?item.imageUrls.map((src,i)=><img key={i} src={src} alt={`${item.title}, фото ${i+1}`}/>):<div className="no-image large">Нет фотографии</div>}</div><section className="detail-content"><p className="kicker">{item.category}</p><h1>{item.title}</h1><div className="detail-place"><MapPin size={18}/>{item.location}</div><dl><div><dt>Цвет</dt><dd>{item.color}</dd></div>{item.brand&&<div><dt>Бренд</dt><dd>{item.brand}</dd></div>}<div><dt>Дата находки</dt><dd>{new Date(item.foundDate).toLocaleDateString('ru-RU')}</dd></div></dl><h2>Описание</h2><p className="description">{item.description}</p><div className="detail-note">Узнали свою вещь? Обратитесь к ответственному за школьное бюро находок и назовите её особые приметы.</div></section></div></main> }
=======
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MapPin } from 'lucide-react'
import { getApprovedItem } from '@/lib/server/db'

type Props = { params: Promise<{ id: string }> }

export const dynamic = 'force-dynamic'

export default async function ItemPage({ params }: Props) {
  const { id } = await params
  const item = getApprovedItem(id)
  if (!item) notFound()
  return <main className="shell page"><Link className="back-link" href="/"><ArrowLeft size={17}/> В каталог</Link><div className="detail-layout"><div className="gallery">{item.imageUrls.length ? item.imageUrls.map((src, index) => <img key={src} src={src} alt={`${item.title}, фото ${index + 1}`}/>) : <div className="no-image large">Нет фотографии</div>}</div><section className="detail-content"><p className="kicker">{item.category}</p><h1>{item.title}</h1><div className="detail-place"><MapPin size={18}/>{item.location}</div><dl><div><dt>Цвет</dt><dd>{item.color}</dd></div>{item.brand && <div><dt>Бренд</dt><dd>{item.brand}</dd></div>}<div><dt>Дата находки</dt><dd>{new Date(`${item.foundDate}T00:00:00`).toLocaleDateString('ru-RU')}</dd></div></dl><h2>Описание</h2><p className="description">{item.description}</p><div className="detail-note">Узнали свою вещь? Обратитесь к ответственному за школьное бюро находок и назовите её особые приметы.</div></section></div></main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
