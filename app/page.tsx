'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Search, Plus, PackageOpen, SlidersHorizontal, X } from 'lucide-react'
import RequestCard from '@/components/request-card'
import type { LostRequest } from '@/lib/catalog'
import { categories } from '@/lib/categories'

export default function HomePage() {
  const [requests, setRequests] = useState<LostRequest[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Все категории')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (category !== 'Все категории') params.set('category', category)
    setLoading(true)
    fetch(`/api/requests?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Не удалось загрузить заявки.')
        setRequests(data.requests)
        setError('')
      })
      .catch((reason) => { if (reason.name !== 'AbortError') setError(reason instanceof Error ? reason.message : 'Ошибка загрузки.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [query, category])

  const totalLabel = useMemo(() => {
    const count = requests.length
    return `${count} ${count === 1 ? 'заявка' : count > 1 && count < 5 ? 'заявки' : 'заявок'}`
  }, [requests.length])

  return (
    <main>
      <section className="hero-section">
        <div className="hero-grid page-container">
          <div className="hero-copy">
            <div className="hero-kicker"><span>WHERE IS MY STAFF?</span><i /> ШКОЛЬНАЯ ДОСКА ПОТЕРЯННЫХ ВЕЩЕЙ</div>
            <h1>Потерял вещь?<br/><span>Создай заявку.</span></h1>
            <p className="hero-lead">Опиши, что пропало и где ты видел это в последний раз. Если кто-то найдёт вещь, он сможет связаться с тобой в чате.</p>
            <div className="hero-actions">
              <Link href="/requests/new" className="button button-primary"><Plus size={18}/> Создать заявку <ArrowRight size={17}/></Link>
              <a className="text-link" href="#requests">Смотреть заявки <ArrowRight size={16}/></a>
            </div>
          </div>
          <aside className="hero-steps" aria-label="Как работает сервис">
            <div className="hero-steps-heading"><span>КАК ЭТО РАБОТАЕТ</span><span>01 — 03</span></div>
            <div className="hero-step"><span className="hero-step-number">01</span><div><strong>Оставь заявку</strong><p>Укажи название, описание и последнее место, где видел вещь.</p></div></div>
            <div className="hero-step"><span className="hero-step-number">02</span><div><strong>Получи отклик</strong><p>Нашедший сможет начать с тобой отдельный чат.</p></div></div>
            <div className="hero-step"><span className="hero-step-number">03</span><div><strong>Договорись о встрече</strong><p>Договоритесь о передаче вещи на перемене на 1 этаже школы.</p></div></div>
          </aside>
        </div>
      </section>

      <section className="requests-section page-container" id="requests">
        <div className="section-heading">
          <div><div className="eyebrow eyebrow-dark">ОБЩАЯ ДОСКА</div><h2>Открытые заявки</h2><p>Посмотри, какие вещи сейчас ищут.</p></div>
          <Link href="/requests/new" className="button button-outline"><Plus size={17}/> Разместить заявку</Link>
        </div>
        <div className="search-panel">
          <div className="search-field"><Search size={19}/><input aria-label="Поиск по заявкам" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например, синий пенал или наушники…"/>{query && <button className="clear-search" type="button" onClick={() => setQuery('')} aria-label="Очистить"><X size={16}/></button>}</div>
          <div className="filter-label"><SlidersHorizontal size={16}/> Категория</div>
          <select aria-label="Фильтр по категории" value={category} onChange={(event) => setCategory(event.target.value)}><option>Все категории</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        <div className="results-line"><span>{loading ? 'Ищем заявки…' : totalLabel}</span><span>Сначала новые</span></div>
        {error && <div className="inline-error">{error}</div>}
        {loading ? <div className="request-grid">{[1,2,3].map((n) => <div className="skeleton-card" key={n}/>)}</div> : requests.length ? (
          <div className="request-grid">{requests.map((request) => <RequestCard key={request.id} request={request}/>)}</div>
        ) : (
          <div className="empty-board"><div className="empty-illustration"><PackageOpen size={30}/><span>?</span></div><h3>{query || category !== 'Все категории' ? 'Ничего не нашлось' : 'Пока никто ничего не потерял'}</h3><p>{query || category !== 'Все категории' ? 'Попробуй изменить запрос или выбрать другую категорию.' : 'Здесь появятся заявки школьников. Потерял что-то? Будь первым, кто расскажет об этом.'}</p><div className="empty-actions">{(query || category !== 'Все категории') && <button className="text-link" type="button" onClick={() => {setQuery('');setCategory('Все категории')}}>Сбросить фильтры</button>}<Link className="button button-primary" href="/requests/new"><Plus size={17}/> Создать заявку</Link></div></div>
        )}
      </section>
    </main>
  )
}
