'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, MapPin, MessageCircle, ShieldCheck, Tag, UserRound, XCircle } from 'lucide-react'
import type { LostRequest, SafeUser } from '@/lib/catalog'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params.id
  const [request, setRequest] = useState<LostRequest | null>(null)
  const [user, setUser] = useState<SafeUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let live = true
    Promise.all([
      fetch(`/api/requests/${id}`, { cache: 'no-store' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Заявка не найдена.'); return data.request as LostRequest }),
      fetch('/api/me', { cache: 'no-store' }).then((response) => response.json()).then((data) => data.user as SafeUser | null).catch(() => null),
    ]).then(([found, current]) => { if (live) { setRequest(found); setUser(current) } })
      .catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Не удалось загрузить заявку.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id])

  async function respond() {
    if (!user) { router.push('/sign-in'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      const response = await fetch(`/api/requests/${id}/respond`, { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось откликнуться.')
      router.push(`/messages/${data.chatId}`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  async function closeRequest() {
    if (!request || !window.confirm('Закрыть заявку? Новые люди больше не смогут откликнуться. Уже созданные чаты останутся доступны.')) return
    setBusy(true); setError(''); setNotice('')
    try {
      const response = await fetch(`/api/requests/${id}/close`, { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось закрыть заявку.')
      setRequest(data.request)
      setNotice('Заявка закрыта. Уже начатые переписки сохранены.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  if (loading) return <main className="page-container detail-page"><div className="skeleton-detail"/></main>
  if (!request) return <main className="page-container detail-page"><Link href="/" className="back-link"><ArrowLeft size={16}/> На главную</Link><div className="empty-board"><h3>Не удалось открыть заявку</h3><p>{error || 'Возможно, она была удалена.'}</p><Link className="button button-primary" href="/">Вернуться к поиску</Link></div></main>

  const isOwner = user?.id === request.ownerId

  return (
    <main className="page-container detail-page">
      <Link href="/" className="back-link"><ArrowLeft size={16}/> Все заявки</Link>
      <div className="detail-layout">
        <article className="detail-main">
          <div className="detail-topline"><span className="category-pill"><Tag size={13}/>{request.category}</span>{request.moderationStatus === 'pending' ? <span className="status-pill status-pending"><Clock3 size={13}/>На проверке</span> : request.moderationStatus === 'rejected' ? <span className="status-pill status-rejected">Не одобрена</span> : <span className={request.status === 'open' ? 'status-pill status-open' : 'status-pill status-closed'}>{request.status === 'open' ? <><span className="status-dot"/>Ищут</> : <><CheckCircle2 size={13}/>Закрыта</>}</span>}</div>
          <h1>{request.title}</h1>
          <div className="detail-meta"><span><UserRound size={15}/>{request.ownerName}</span><span><CalendarDays size={15}/>Потеряно {formatDate(request.lostDate)}</span></div>
          {request.photoUrl && <img className="detail-request-photo" src={request.photoUrl} alt={`Фотография вещи: ${request.title}`}/>}
          {request.moderationStatus === 'pending' && <div className="moderation-notice"><Clock3 size={17}/><span>Заявка отправлена и ожидает проверки. Её пока видишь только ты и администраторы.</span></div>}
          {request.moderationStatus === 'rejected' && <div className="moderation-notice moderation-notice-rejected"><ShieldCheck size={17}/><span>Заявка не прошла модерацию и не отображается в общем поиске. Обратись к администратору, если нужна помощь.</span></div>}
          <div className="detail-description"><h2>Описание</h2><p>{request.description}</p></div>
          <div className="detail-place"><div className="place-icon"><MapPin size={19}/></div><div><small>Последнее известное место</small><strong>{request.location}</strong></div></div>
          {notice && <div className="form-success"><CheckCircle2 size={17}/>{notice}</div>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="detail-privacy"><ShieldCheck size={18}/><p><strong>Не публикуем личные контакты</strong><br/>Напиши автору через чат на сайте. Не переходи в сторонние мессенджеры и не сообщай личные данные.</p></div>
        </article>
        <aside className="detail-aside">
          <div className="aside-card response-card">
            <div className="response-icon"><MessageCircle size={23}/></div>
            <h3>{request.moderationStatus === 'pending' ? 'Заявка на проверке' : request.moderationStatus === 'rejected' ? 'Заявка не опубликована' : request.status === 'open' ? 'Ты видел эту вещь?' : 'Заявка закрыта'}</h3>
            <p>{request.moderationStatus === 'pending' ? 'После проверки модератором заявка появится в общем поиске. До этого отклики недоступны.' : request.moderationStatus === 'rejected' ? 'Эта заявка не будет показана в общем поиске.' : request.status === 'open' ? 'Откликнись — автор получит сообщение в разделе чатов, и вы сможете обсудить детали.' : 'Новые отклики больше не принимаются. Если вы уже общались, чат останется доступен.'}</p>
            {request.moderationStatus === 'approved' && request.status === 'open' && !isOwner && (user ? <button className="button button-primary button-full" onClick={respond} disabled={busy}>{busy ? 'Открываем чат…' : <>Откликнуться <MessageCircle size={17}/></>}</button> : <Link className="button button-primary button-full" href="/sign-in">Войти, чтобы откликнуться</Link>)}
            {isOwner && request.status === 'open' && <button className="button button-danger-outline button-full" onClick={closeRequest} disabled={busy}><XCircle size={17}/> Закрыть заявку</button>}
            {isOwner && <Link className="button button-outline button-full" href="/account">К моим заявкам</Link>}
            <div className="response-count-large"><MessageCircle size={15}/><strong>{request.responseCount}</strong> {request.responseCount === 1 ? 'отклик' : 'откликов'}</div>
          </div>
          <div className="aside-card mini-safety"><Clock3 size={18}/><p><strong>Передача вещи</strong><br/>Встречайтесь на перемене на 1 этаже школы.</p></div>
        </aside>
      </div>
    </main>
  )
}
