'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Ban, Flag, MapPin, Send, ShieldAlert, ShieldCheck, UserRound, X, Users, ExternalLink, LockKeyhole } from 'lucide-react'
import type { ChatDetail, ChatMessage, ChatParticipant } from '@/lib/catalog'

type ChatPayload = { chat: ChatDetail; messages: ChatMessage[]; viewerId: string; isAdminView: boolean; participants?: ChatParticipant[] }

export default function ChatPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const [chat, setChat] = useState<ChatDetail | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [participants, setParticipants] = useState<ChatParticipant[]>([])
  const [viewerId, setViewerId] = useState('')
  const [isAdminView, setIsAdminView] = useState(false)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Оскорбления или травля')
  const [reportDetails, setReportDetails] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  const [reportNotice, setReportNotice] = useState('')
  const [error, setError] = useState('')
  const [banBusy, setBanBusy] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(false)
  const initialLoaded = useRef(false)
  const previousCount = useRef(0)

  const load = useCallback(async (silent = false) => {
    if (loadingRef.current) return
    loadingRef.current = true
    try {
      const response = await fetch(`/api/chats/${id}${initialLoaded.current ? '' : '?audit=1'}`, { cache: 'no-store' })
      const data = await response.json() as ChatPayload & { error?: string }
      if (!response.ok) throw new Error(data.error || 'Не удалось открыть чат.')
      setChat(data.chat)
      setMessages(data.messages)
      setViewerId(data.viewerId)
      setIsAdminView(data.isAdminView)
      setParticipants(data.participants ?? [])
      setError('')
      const nextCount = data.messages.length
      if (!initialLoaded.current || nextCount > previousCount.current) {
        window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: initialLoaded.current ? 'smooth' : 'auto', block: 'end' }), 40)
      }
      previousCount.current = nextCount
      initialLoaded.current = true
    } catch (reason) {
      if (!silent) setError(reason instanceof Error ? reason.message : 'Ошибка загрузки переписки.')
    } finally {
      if (!silent) setLoading(false)
      loadingRef.current = false
    }
  }, [id])

  useEffect(() => { initialLoaded.current = false; previousCount.current = 0; void load() }, [load])
  useEffect(() => {
    const timer = window.setInterval(() => { void load(true) }, 2000)
    return () => window.clearInterval(timer)
  }, [load])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = body.trim()
    if (!text || sending) return
    setSending(true); setError('')
    try {
      const response = await fetch(`/api/chats/${id}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: text }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось отправить сообщение.')
      setMessages((current) => current.some((message) => message.id === data.message.id) ? current : [...current, data.message])
      previousCount.current += 1
      setBody('')
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Ошибка отправки.') }
    finally { setSending(false) }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (reportBusy) return
    setReportBusy(true); setError('')
    try {
      const response = await fetch(`/api/chats/${id}/reports`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось отправить жалобу.')
      setReportNotice(data.alreadyReported ? 'Жалоба на этот чат уже отправлена и ожидает рассмотрения.' : 'Жалоба отправлена администраторам.')
      setReportOpen(false); setReportDetails('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось отправить жалобу.') }
    finally { setReportBusy(false) }
  }

  async function toggleBan(participant: ChatParticipant) {
    const banned = participant.isBanned !== 1
    if (!window.confirm(`${banned ? 'Заблокировать' : 'Разблокировать'} аккаунт ${participant.username}?`)) return
    setBanBusy(participant.id)
    try {
      const response = await fetch(`/api/admin/users/${participant.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось изменить статус аккаунта.')
      setParticipants((current) => current.map((item) => item.id === participant.id ? { ...item, isBanned: banned ? 1 : 0 } : item))
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось изменить статус аккаунта.') }
    finally { setBanBusy('') }
  }

  const otherName = chat ? (viewerId === chat.ownerId ? chat.finderName : chat.ownerName) : ''
  if (loading) return <main className="page-container chat-page"><div className="skeleton-detail"/></main>
  if (!chat) return <main className="page-container chat-page"><Link href="/messages" className="back-link"><ArrowLeft size={16}/> К сообщениям</Link><div className="empty-board"><h3>Чат недоступен</h3><p>{error || 'Возможно, у тебя нет доступа к этой переписке.'}</p></div></main>

  return <main className="page-container chat-page">
    <Link href="/messages" className="back-link"><ArrowLeft size={16}/> Все сообщения</Link>
    <div className={`chat-layout ${isAdminView ? 'chat-layout-admin' : ''}`}>
      <section className="chat-window">
        <header className="chat-window-head">
          <span className="chat-avatar"><UserRound size={20}/></span>
          <div className="chat-person"><strong>{isAdminView ? chat.requestTitle : otherName}</strong><small>{isAdminView ? `${chat.ownerName} · ${chat.finderName}` : `Заявка: ${chat.requestTitle}`}</small></div>
          <Link href={`/requests/${chat.requestId}`} className="chat-request-link">К заявке <ExternalLink size={14}/></Link>
        </header>
        {isAdminView && <div className="admin-read-banner"><ShieldAlert size={17}/><span>Вы вошли как администратор. Можно написать участникам от имени администрации; ваши сообщения будут явно помечены.</span></div>}
        <div className="chat-context"><MapPin size={15}/><span>Место: <strong>{chat.requestLocation}</strong></span><span className={chat.requestStatus === 'open' ? 'status-pill status-open' : 'status-pill status-closed'}>{chat.requestStatus === 'open' ? 'Заявка открыта' : 'Заявка закрыта'}</span><small className="chat-live-status"><i/> обновляется автоматически</small></div>
        {!isAdminView && <div className="chat-report-bar"><span>Возникла проблема с перепиской?</span><button type="button" className="chat-report-trigger" onClick={() => { setReportOpen((open) => !open); setReportNotice('') }}>{reportOpen ? <X size={15}/> : <Flag size={15}/>} {reportOpen ? 'Закрыть' : 'Пожаловаться на чат'}</button></div>}
        {reportNotice && <div className="chat-report-success" role="status">{reportNotice}</div>}
        {reportOpen && !isAdminView && <form className="chat-report-form" onSubmit={submitReport}>
          <div className="chat-report-form-head"><div><strong>Жалоба на переписку</strong><p>Обращение увидят только администраторы.</p></div><Flag size={18}/></div>
          <label>Причина<select value={reportReason} onChange={(event) => setReportReason(event.target.value)}><option>Оскорбления или травля</option><option>Просьбы сообщить личные данные</option><option>Подозрительное поведение</option><option>Спам или сообщения не по теме</option><option>Другое</option></select></label>
          <label>Пояснение <span>(необязательно)</span><textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} maxLength={1000} rows={3} placeholder="Кратко опиши, что произошло…"/></label>
          <div className="chat-report-form-foot"><small>{reportDetails.length}/1000</small><button className="button button-primary" type="submit" disabled={reportBusy}>{reportBusy ? 'Отправляем…' : 'Отправить жалобу'}</button></div>
        </form>}
        <div className="chat-messages">
          <div className="chat-start-note"><span className="chat-start-icon"><ShieldCheck size={17}/></span><p><strong>Обсудите возврат вещи</strong><br/>Не отправляйте телефон, адрес или другие личные данные. Договоритесь о передаче вещи на перемене на 1 этаже школы.</p></div>
          {messages.length ? messages.map((message) => <div key={message.id} className={`message-row ${message.senderId === viewerId ? 'message-own' : ''} ${message.senderRole === 'admin' ? 'message-admin' : ''}`}><div className="message-bubble"><div className="message-bubble-head"><div className="message-sender">{message.senderId === viewerId ? (isAdminView ? 'Вы · администрация' : 'Вы') : message.senderRole === 'admin' ? `${message.senderName} · администрация` : message.senderName}</div>{message.senderRole === 'admin' && <span className="message-admin-tag">АДМИН</span>}</div><p>{message.body}</p><time>{new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.createdAt))}</time></div></div>) : <div className="first-message-hint">Чат создан. Напиши первым, чтобы начать разговор.</div>}
          <div ref={endRef}/>
        </div>
        {error && <div className="chat-error">{error}</div>}
        <form className={`chat-composer ${isAdminView ? 'chat-composer-admin' : ''}`} onSubmit={send}>
          {isAdminView && <div className="admin-compose-label"><ShieldCheck size={14}/> Сообщение от администрации</div>}
          <div className="chat-composer-row"><textarea value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} maxLength={1500} rows={1} placeholder={isAdminView ? 'Напишите участникам чата…' : 'Напиши сообщение…'} aria-label="Текст сообщения"/><button className="send-button" type="submit" disabled={sending || !body.trim()} aria-label="Отправить сообщение"><Send size={18}/></button></div>
          <span>Enter — отправить · {body.length}/1500</span>
        </form>
        <div className="chat-admin-note"><ShieldCheck size={14}/> {isAdminView ? 'Административные сообщения сохраняются в общей истории чата.' : 'Сообщения могут проверяться администраторами школы.'}</div>
      </section>

      {isAdminView && <aside className="chat-admin-sidebar">
        <div className="chat-sidebar-title"><div><Users size={17}/><strong>Участники чата</strong></div><span>{participants.length}</span></div>
        <p className="chat-sidebar-hint">Профили доступны только администраторам. Здесь можно проверить аккаунт и при необходимости применить блокировку.</p>
        {participants.map((participant) => <article className="chat-participant-card" key={participant.id}>
          <div className="chat-participant-avatar">{participant.username.slice(0,1).toUpperCase()}</div>
          <div className="chat-participant-main"><strong>{participant.username}</strong><small>{participant.email}</small><span className={participant.isBanned ? 'participant-banned' : 'participant-active'}>{participant.isBanned === 1 ? 'Аккаунт заблокирован' : participant.role === 'admin' ? 'Администратор' : 'Активный аккаунт'}</span></div>
          <Link href={`/admin/users/${participant.id}`} className="participant-profile-link">Профиль <ExternalLink size={13}/></Link>
          {participant.role !== 'admin' && <button type="button" className={participant.isBanned ? 'participant-unban' : 'participant-ban'} disabled={banBusy === participant.id} onClick={() => void toggleBan(participant)}>{participant.isBanned ? <LockKeyhole size={14}/> : <Ban size={14}/>} {participant.isBanned === 1 ? 'Разблокировать' : 'Заблокировать'}</button>}
        </article>)}
        <div className="chat-sidebar-foot"><ShieldAlert size={15}/> Все административные действия фиксируются.</div>
      </aside>}
    </div>
  </main>
}
