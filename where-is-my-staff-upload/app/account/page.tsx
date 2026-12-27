'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Clock3, MessageCircle, PackagePlus, Plus, ShieldCheck, UserRound } from 'lucide-react'
import RequestCard from '@/components/request-card'
import type { ChatSummary, LostRequest, SafeUser } from '@/lib/catalog'

export default function AccountPage() {
  const [user, setUser] = useState<SafeUser | null>(null)
  const [requests, setRequests] = useState<LostRequest[]>([])
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    Promise.all([
      fetch('/api/me', { cache: 'no-store' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error('Войдите в аккаунт, чтобы открыть личный кабинет.'); return data.user as SafeUser }),
      fetch('/api/me/requests', { cache: 'no-store' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Не удалось загрузить заявки.'); return data.requests as LostRequest[] }),
      fetch('/api/chats', { cache: 'no-store' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Не удалось загрузить чаты.'); return data.chats as ChatSummary[] }),
    ]).then(([current, ownRequests, ownChats]) => { if (live) { setUser(current); setRequests(ownRequests); setChats(ownChats) } })
      .catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])

  if (loading) return <main className="page-container account-page"><div className="skeleton-detail"/></main>
  if (!user) return <main className="page-container account-page"><div className="login-needed"><div className="login-needed-icon"><UserRound size={27}/></div><h1>Личный кабинет</h1><p>{error || 'Войдите, чтобы управлять своими заявками и сообщениями.'}</p><Link className="button button-primary" href="/sign-in">Войти в аккаунт <ArrowRight size={17}/></Link><p className="small-muted">Нет аккаунта? <Link href="/sign-up">Зарегистрироваться</Link></p></div></main>

  const openCount = requests.filter((request) => request.status === 'open' && request.moderationStatus === 'approved').length
  return (
    <main className="page-container account-page">
      <div className="account-welcome"><div><div className="eyebrow eyebrow-dark">ЛИЧНЫЙ КАБИНЕТ</div><h1>Привет, {user.username}!</h1><p>Здесь собраны твои заявки и переписки.</p></div><Link className="button button-primary" href="/requests/new"><Plus size={18}/> Новая заявка</Link></div>
      <div className="account-stats"><div className="account-stat"><span className="stat-icon stat-violet"><PackagePlus size={19}/></span><div><strong>{requests.length}</strong><small>Всего заявок</small></div></div><div className="account-stat"><span className="stat-icon stat-green"><Clock3 size={19}/></span><div><strong>{openCount}</strong><small>Открыто</small></div></div><div className="account-stat"><span className="stat-icon stat-blue"><MessageCircle size={19}/></span><div><strong>{chats.length}</strong><small>Переписок</small></div></div></div>
      <div className="account-columns">
        <section className="account-section"><div className="subsection-heading"><div><h2>Мои заявки</h2><p>Следи за статусом и откликами.</p></div><Link className="small-action-link" href="/requests/new">Добавить <Plus size={15}/></Link></div>
          {requests.length ? <div className="account-request-list">{requests.map((request) => <Link href={`/requests/${request.id}`} className="account-request-row" key={request.id}><div className="request-row-icon"><PackagePlus size={19}/></div><div className="request-row-copy"><strong>{request.title}</strong><span>{request.category} · {request.location}</span></div><div className="request-row-side"><span className={request.moderationStatus === 'pending' ? 'status-pill status-pending' : request.moderationStatus === 'rejected' ? 'status-pill status-rejected' : request.status === 'open' ? 'status-pill status-open' : 'status-pill status-closed'}>{request.moderationStatus === 'pending' ? 'На проверке' : request.moderationStatus === 'rejected' ? 'Не одобрена' : request.status === 'open' ? 'Открыта' : 'Закрыта'}</span><small><MessageCircle size={13}/>{request.responseCount}</small></div><ArrowRight size={16} className="row-arrow"/></Link>)}</div> : <div className="empty-compact"><PackagePlus size={24}/><strong>Заявок пока нет</strong><span>Создай первую — может, кто-то уже нашёл твою вещь.</span><Link href="/requests/new">Создать заявку <ArrowRight size={14}/></Link></div>}
        </section>
        <section className="account-section"><div className="subsection-heading"><div><h2>Последние чаты</h2><p>Обсуждения с теми, кто откликнулся.</p></div><Link className="small-action-link" href="/messages">Все чаты <ArrowRight size={15}/></Link></div>
          {chats.length ? <div className="mini-chat-list">{chats.slice(0, 5).map((chat) => <Link href={`/messages/${chat.id}`} className="mini-chat-row" key={chat.id}><span className="chat-avatar"><UserRound size={17}/></span><span className="mini-chat-content"><strong>{chat.participantName}</strong><small>{chat.requestTitle}</small><em>{chat.lastMessage}</em></span><ArrowRight size={15}/></Link>)}</div> : <div className="empty-compact"><MessageCircle size={24}/><strong>Сообщений пока нет</strong><span>Отклики на твои заявки появятся здесь.</span><Link href="/">Посмотреть доску <ArrowRight size={14}/></Link></div>}
        </section>
      </div>
      <div className="account-footnote"><ShieldCheck size={17}/><span>Твой email не показывается другим пользователям. Переписки могут просматривать администраторы школы для модерации.</span></div>
      {user.role === 'admin' && <div className="admin-shortcut"><ShieldCheck size={18}/><span>У тебя есть права администратора.</span><Link href="/admin">Открыть панель <ArrowRight size={14}/></Link></div>}
    </main>
  )
}
