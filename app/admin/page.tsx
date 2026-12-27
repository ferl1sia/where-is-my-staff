'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Activity, ArrowRight, Ban, CheckCircle2, Clock3, Flag, MessageCircle, MessageSquareText, PackageSearch, ShieldCheck, Users, XCircle } from 'lucide-react'
import type { ChatSummary, LostRequest } from '@/lib/catalog'

type AdminUser = { id: string; username: string; email: string; role: 'user' | 'admin'; isBanned: number; createdAt: string; requestCount: number; chatCount: number }
type Stats = { users: number; openRequests: number; pendingRequests: number; closedRequests: number; chats: number; messages: number; bannedUsers: number; openReports: number }
type AdminReport = {
  id: string
  chatId: string
  requestTitle: string
  reporterId: string
  reporterName: string
  reportedName: string
  reason: string
  details: string
  status: 'open' | 'reviewed' | 'dismissed'
  createdAt: string
  reviewedAt: string | null
  reviewNote: string
}
type Tab = 'requests' | 'reports' | 'chats' | 'users'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('requests')
  const [requests, setRequests] = useState<LostRequest[]>([])
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [reports, setReports] = useState<AdminReport[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  async function load(silent = false) {
    if (!silent) setLoading(true)
    setError('')
    try {
      const urls = ['/api/admin/stats', '/api/admin/requests', '/api/admin/reports', '/api/admin/chats', '/api/admin/users']
      const responses = await Promise.all(urls.map((url) => fetch(url, { cache: 'no-store' })))
      const data = await Promise.all(responses.map((response) => response.json()))
      for (let index = 0; index < responses.length; index += 1) {
        if (!responses[index].ok) throw new Error(data[index].error || 'Нет доступа к панели администратора.')
      }
      setStats(data[0].stats)
      setRequests(data[1].requests)
      setReports(data[2].reports)
      setChats(data[3].chats)
      setUsers(data[4].users)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить панель.')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get('tab') as Tab | null
    if (requestedTab && ['requests', 'reports', 'chats', 'users'].includes(requestedTab)) setTab(requestedTab)
    const handleTabRequest = (event: Event) => {
      const requested = (event as CustomEvent<string>).detail
      if (['requests', 'reports', 'chats', 'users'].includes(requested)) setTab(requested as Tab)
    }
    window.addEventListener('wims-admin-tab', handleTabRequest)
    void load()
    const timer = window.setInterval(() => { void load(true) }, 5000)
    return () => { window.clearInterval(timer); window.removeEventListener('wims-admin-tab', handleTabRequest) }
  }, [])

  async function reviewRequest(request: LostRequest, status: 'approved' | 'rejected') {
    const action = status === 'approved' ? 'Одобрить и опубликовать эту заявку?' : 'Отклонить эту заявку? Она не появится в общем поиске.'
    if (!window.confirm(action)) return
    setBusyId(request.id)
    setError('')
    try {
      const response = await fetch(`/api/admin/requests/${request.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось обработать заявку.')
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setStats((current) => current ? {
        ...current,
        pendingRequests: Math.max(0, current.pendingRequests - 1),
        openRequests: current.openRequests + (status === 'approved' && request.status === 'open' ? 1 : 0),
      } : current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Произошла ошибка.')
    } finally {
      setBusyId('')
    }
  }

  async function toggleBan(user: AdminUser) {
    const banned = user.isBanned !== 1
    const message = banned ? `Заблокировать аккаунт ${user.username}? Пользователь будет автоматически выведен из системы.` : `Снять блокировку с аккаунта ${user.username}?`
    if (!window.confirm(message)) return
    setBusyId(user.id)
    setError('')
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось изменить статус аккаунта.')
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, isBanned: banned ? 1 : 0 } : item))
      setStats((current) => current ? { ...current, bannedUsers: current.bannedUsers + (banned ? 1 : -1) } : current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Произошла ошибка.')
    } finally {
      setBusyId('')
    }
  }

  async function reviewReport(report: AdminReport, status: 'reviewed' | 'dismissed') {
    const label = status === 'reviewed' ? 'отметить жалобу рассмотренной' : 'отклонить жалобу'
    if (!window.confirm(`Вы уверены, что хотите ${label}?`)) return
    setBusyId(report.id)
    setError('')
    try {
      const response = await fetch(`/api/admin/reports/${report.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось обновить жалобу.')
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, status, reviewedAt: new Date().toISOString() } : item))
      setStats((current) => current && report.status === 'open' ? { ...current, openReports: Math.max(0, current.openReports - 1) } : current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Произошла ошибка.')
    } finally {
      setBusyId('')
    }
  }

  const openReports = reports.filter((report) => report.status === 'open').length

  return <main className="page-container admin-page">
    <div className="admin-title-row">
      <div><div className="eyebrow eyebrow-dark">УПРАВЛЕНИЕ СООБЩЕСТВОМ</div><h1>Панель администратора</h1><p>Модерация заявок, жалобы, переписки и учётные записи.</p></div>
      <div className="admin-shield"><ShieldCheck size={26}/><span>Администратор</span></div>
    </div>
    {error && <div className="form-error admin-error">{error} {error.includes('Войдите') && <Link href="/sign-in">Войти</Link>}</div>}
    {stats && <div className="admin-stats-grid">
      <div className="admin-stat-card admin-stat-report"><span><Clock3 size={18}/></span><strong>{stats.pendingRequests}</strong><small>На проверке</small></div>
      <div className="admin-stat-card"><span><Users size={18}/></span><strong>{stats.users}</strong><small>Пользователей</small></div>
      <div className="admin-stat-card"><span><Activity size={18}/></span><strong>{stats.openRequests}</strong><small>Опубликовано</small></div>
      <div className="admin-stat-card"><span><MessageCircle size={18}/></span><strong>{stats.chats}</strong><small>Чатов</small></div>
      <div className="admin-stat-card"><span><MessageSquareText size={18}/></span><strong>{stats.messages}</strong><small>Сообщений</small></div>
      <div className="admin-stat-card admin-stat-warning"><span><Ban size={18}/></span><strong>{stats.bannedUsers}</strong><small>Заблокировано</small></div>
      <div className="admin-stat-card admin-stat-report"><span><Flag size={18}/></span><strong>{stats.openReports}</strong><small>Новых жалоб</small></div>
    </div>}

    <div className="admin-workspace">
      <div className="admin-tabs">
        <button className={tab === 'requests' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('requests')}><PackageSearch size={17}/> Заявки <span>{requests.length}</span></button>
        <button className={tab === 'reports' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('reports')}><Flag size={17}/> Жалобы <span>{openReports}</span></button>
        <button className={tab === 'chats' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('chats')}><MessageCircle size={17}/> Все чаты <span>{chats.length}</span></button>
        <button className={tab === 'users' ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab('users')}><Users size={17}/> Пользователи <span>{users.length}</span></button>
      </div>
      <div className="admin-panel">
        {loading ? <div className="admin-skeleton"/> : tab === 'requests' ? <>
          <div className="admin-panel-heading"><div><h2>Очередь модерации</h2><p>Новые заявки не видны другим участникам, пока администратор их не одобрит.</p></div><span className="admin-counter">{requests.length} ожидают</span></div>
          {requests.length ? <div className="admin-approval-list">{requests.map((request) => <article className="admin-approval-card" key={request.id}>
            <div className="admin-approval-main">
              {request.photoUrl ? <img className="admin-approval-image" src={request.photoUrl} alt={`Фото: ${request.title}`}/> : <div className="admin-approval-image admin-approval-no-image"><PackageSearch size={27}/><span>Без фото</span></div>}
              <div className="admin-approval-copy"><div className="admin-report-top"><span className="category-pill">{request.category}</span><span className="status-pill status-pending">На проверке</span></div>
                <h3>{request.title}</h3><p>{request.description}</p>
                <div className="admin-approval-meta"><span>Автор: <strong>{request.ownerName}</strong></span><span>Место: <strong>{request.location}</strong></span><span>{formatDate(request.createdAt)}</span></div>
                <Link href={`/requests/${request.id}`} className="admin-view-link">Открыть заявку <ArrowRight size={15}/></Link>
              </div>
            </div>
            <div className="admin-approval-actions">
              <button className="admin-reject-button" disabled={busyId === request.id} onClick={() => reviewRequest(request, 'rejected')}>{busyId === request.id ? 'Сохраняем…' : 'Отклонить'}</button>
              <button className="admin-approve-button" disabled={busyId === request.id} onClick={() => reviewRequest(request, 'approved')}><CheckCircle2 size={16}/> Одобрить и опубликовать</button>
            </div>
          </article>)}</div> : <div className="admin-empty"><CheckCircle2 size={25}/><strong>Очередь пуста</strong><span>Новые заявки появятся здесь после отправки школьниками.</span></div>}
        </> : tab === 'reports' ? <>
          <div className="admin-panel-heading"><div><h2>Жалобы на чаты</h2><p>Обращения участников. Новые жалобы отображаются первыми.</p></div><span className="admin-counter">{openReports} новых</span></div>
          {reports.length ? <div className="admin-report-list">{reports.map((report) => <article className="admin-report-card" key={report.id}>
            <div className="admin-report-top"><span className="admin-report-reason"><Flag size={15}/>{report.reason}</span><span className={`report-status report-status-${report.status}`}>{report.status === 'open' ? 'Новая' : report.status === 'reviewed' ? 'Рассмотрена' : 'Отклонена'}</span></div>
            <h3>{report.requestTitle}</h3>
            <div className="admin-report-meta"><span>Жалуется: <strong>{report.reporterName}</strong></span><span>На участника: <strong>{report.reportedName}</strong></span><time>{formatDate(report.createdAt)}</time></div>
            {report.details && <p className="admin-report-details">{report.details}</p>}
            <div className="admin-report-foot"><Link href={`/messages/${report.chatId}`} className="admin-view-link">Открыть чат <ArrowRight size={15}/></Link>
              {report.status === 'open' ? <div className="admin-report-actions"><button className="report-dismiss-button" disabled={busyId === report.id} onClick={() => reviewReport(report, 'dismissed')}>Отклонить</button><button className="report-review-button" disabled={busyId === report.id} onClick={() => reviewReport(report, 'reviewed')}>{busyId === report.id ? 'Сохраняем…' : 'Отметить рассмотренной'}</button></div> : <small className="report-reviewed-at">{report.reviewedAt ? `Обработана ${formatDate(report.reviewedAt)}` : 'Обработана'}</small>}
            </div>
          </article>)}</div> : <div className="admin-empty"><Flag size={25}/><strong>Жалоб пока нет</strong><span>Новые обращения участников появятся здесь.</span></div>}
        </> : tab === 'chats' ? <>
          <div className="admin-panel-heading"><div><h2>Все переписки</h2><p>Администраторы имеют доступ ко всем сообщениям для обеспечения безопасности.</p></div><span className="admin-counter">{chats.length} чатов</span></div>
          {chats.length ? <div className="admin-chat-table">{chats.map((chat) => <div className="admin-chat-row" key={chat.id}><div className="admin-chat-icon"><MessageCircle size={18}/></div><div className="admin-chat-info"><strong>{chat.requestTitle}</strong><span>Участник: {chat.participantName}</span><small>{chat.lastMessage}</small></div><div className="admin-chat-status"><span className={chat.requestStatus === 'open' ? 'status-pill status-open' : 'status-pill status-closed'}>{chat.requestStatus === 'open' ? 'Открыта' : 'Закрыта'}</span><small>{new Date(chat.lastMessageAt).toLocaleDateString('ru-RU')}</small></div><Link href={`/messages/${chat.id}`} className="admin-view-link">Читать <ArrowRight size={15}/></Link></div>)}</div> : <div className="admin-empty"><MessageCircle size={25}/><strong>Переписок пока нет</strong><span>Чаты появятся, когда школьники начнут откликаться на заявки.</span></div>}
        </> : <>
          <div className="admin-panel-heading"><div><h2>Участники</h2><p>Блокировка запрещает вход в аккаунт и отправку сообщений.</p></div><span className="admin-counter">{users.length} аккаунтов</span></div>
          {users.length ? <div className="admin-user-table">{users.map((user) => <div className="admin-user-row" key={user.id}><div className="admin-user-avatar">{user.username.slice(0, 1).toUpperCase()}</div><div className="admin-user-info"><Link href={`/admin/users/${user.id}`} className="admin-user-profile-link"><strong>{user.username}{user.role === 'admin' && <span className="role-label">ADMIN</span>}</strong></Link><span>{user.email}</span><small>{user.requestCount} заявок · {user.chatCount} чатов</small></div><div className="admin-user-state">{user.role === 'admin' ? <span className="user-state-admin"><ShieldCheck size={14}/> Администратор</span> : user.isBanned === 1 ? <span className="user-state-banned"><XCircle size={14}/> Заблокирован</span> : <span className="user-state-active"><CheckCircle2 size={14}/> Активен</span>}</div>{user.role !== 'admin' && <button className={user.isBanned === 1 ? 'unban-button' : 'ban-button'} disabled={busyId === user.id} onClick={() => toggleBan(user)}>{user.isBanned === 1 ? 'Разблокировать' : <><Ban size={14}/> Заблокировать</>}</button>}</div>)}</div> : <div className="admin-empty"><Users size={25}/><strong>Пользователей пока нет</strong></div>}
        </>}
      </div>
    </div>
    <div className="admin-disclosure"><ShieldCheck size={18}/><p><strong>Ответственное администрирование</strong><br/>Заявки и жалобы проверяются для безопасности школьного сообщества. Просмотр чатов и административные действия фиксируются. Не передавайте содержимое переписок посторонним.</p></div>
  </main>
}
