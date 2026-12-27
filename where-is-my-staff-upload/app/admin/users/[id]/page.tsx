'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowLeft, Ban, CheckCircle2, ExternalLink, LockKeyhole, Mail, MessageCircle, PackageSearch, ShieldCheck, UserRound } from 'lucide-react'
import type { LostRequest } from '@/lib/catalog'

type Profile = { id: string; username: string; email: string; role: 'user' | 'admin'; isBanned: number; createdAt: string; emailVerified: boolean; requests: LostRequest[]; chats: { id: string; requestTitle: string; lastMessageAt: string; otherName: string }[] }

export default function AdminUserProfilePage() {
  const params = useParams<{ id: string }>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const response = await fetch(`/api/admin/users/${params.id}`, { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось загрузить профиль.')
      setProfile(data.profile)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Ошибка загрузки профиля.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [params.id])

  async function toggleBan() {
    if (!profile || busy) return
    const banned = profile.isBanned !== 1
    if (!window.confirm(`${banned ? 'Заблокировать' : 'Разблокировать'} пользователя ${profile.username}?`)) return
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/admin/users/${profile.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось изменить статус аккаунта.')
      setProfile((current) => current ? { ...current, isBanned: banned ? 1 : 0 } : current)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Ошибка блокировки.') }
    finally { setBusy(false) }
  }

  if (loading) return <main className="page-container admin-page"><div className="skeleton-detail"/></main>
  if (!profile) return <main className="page-container admin-page"><Link href="/admin" className="back-link"><ArrowLeft size={16}/> Админ-панель</Link><div className="empty-board"><h3>Профиль недоступен</h3><p>{error}</p></div></main>

  return <main className="page-container admin-page admin-user-profile-page">
    <Link href="/admin" className="back-link"><ArrowLeft size={16}/> Админ-панель</Link>
    <section className="admin-profile-header">
      <div className="admin-profile-avatar"><UserRound size={30}/></div>
      <div className="admin-profile-copy"><div className="eyebrow eyebrow-dark">ПРОФИЛЬ УЧАСТНИКА</div><h1>{profile.username}</h1><p><Mail size={15}/>{profile.email}</p><small>В системе с {new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' }).format(new Date(profile.createdAt))} · {profile.emailVerified ? 'Email подтверждён' : 'Email не подтверждён'}</small></div>
      <div className="admin-profile-actions">{profile.role === 'admin' ? <span className="profile-role-admin"><ShieldCheck size={15}/> Администратор</span> : <button type="button" className={profile.isBanned ? 'unban-button' : 'ban-button'} disabled={busy} onClick={() => void toggleBan()}>{profile.isBanned ? <LockKeyhole size={15}/> : <Ban size={15}/>} {profile.isBanned ? 'Разблокировать' : 'Заблокировать'}</button>}</div>
    </section>
    {error && <div className="form-error admin-error">{error}</div>}
    <div className="admin-profile-stats"><div><strong>{profile.requests.length}</strong><span>Заявок</span></div><div><strong>{profile.chats.length}</strong><span>Переписок</span></div><div><strong>{profile.isBanned ? 'Да' : 'Нет'}</strong><span>Блокировка</span></div></div>
    <section className="admin-profile-section"><header><div><h2><PackageSearch size={18}/> Заявки участника</h2><p>Все заявки, включая ожидающие модерации и отклонённые.</p></div></header>
      {profile.requests.length ? <div className="admin-profile-list">{profile.requests.map((request) => <Link href={`/requests/${request.id}`} className="admin-profile-list-row" key={request.id}>{request.photoUrl ? <img src={request.photoUrl} alt=""/> : <span className="admin-profile-list-icon"><PackageSearch size={18}/></span>}<span><strong>{request.title}</strong><small>{request.category} · {request.location}</small></span><em className={`moderation-state-${request.moderationStatus}`}>{request.moderationStatus === 'approved' ? 'Одобрена' : request.moderationStatus === 'pending' ? 'На проверке' : 'Отклонена'}</em><ExternalLink size={15}/></Link>)}</div> : <div className="admin-profile-empty">Пользователь пока не создавал заявок.</div>}
    </section>
    <section className="admin-profile-section"><header><div><h2><MessageCircle size={18}/> Переписки</h2><p>Открыть любую переписку для проверки или вмешательства.</p></div></header>
      {profile.chats.length ? <div className="admin-profile-list">{profile.chats.map((chat) => <Link href={`/messages/${chat.id}`} className="admin-profile-list-row" key={chat.id}><span className="admin-profile-list-icon"><MessageCircle size={18}/></span><span><strong>{chat.requestTitle}</strong><small>Собеседник: {chat.otherName}</small></span><span className="admin-profile-date">{new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(chat.lastMessageAt))}</span><ExternalLink size={15}/></Link>)}</div> : <div className="admin-profile-empty">У пользователя пока нет переписок.</div>}
    </section>
  </main>
}
