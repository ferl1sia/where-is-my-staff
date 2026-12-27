'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, MessageCircle, ShieldCheck, UserRound } from 'lucide-react'
import type { ChatSummary } from '@/lib/catalog'

function formatWhen(value: string) {
  const date = new Date(value)
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date)
}

export default function MessagesPage() {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    const load = async (initial = false) => {
      try {
        const response = await fetch('/api/chats', { cache: 'no-store' })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Не удалось загрузить сообщения.')
        if (live) setChats(data.chats)
        if (live) setError('')
      } catch (reason) { if (live && initial) setError(reason instanceof Error ? reason.message : 'Ошибка загрузки.') }
      finally { if (live && initial) setLoading(false) }
    }
    void load(true)
    const timer = window.setInterval(() => { void load(false) }, 4000)
    return () => { live = false; window.clearInterval(timer) }
  }, [])

  return <main className="page-container messages-page">
    <div className="messages-heading"><div><div className="eyebrow eyebrow-dark">ЛИЧНОЕ ОБЩЕНИЕ</div><h1>Сообщения</h1><p>Здесь можно обсудить детали и договориться о возврате вещи.</p></div><div className="messages-heading-icon"><MessageCircle size={26}/></div></div>
    <div className="messages-panel">
      <div className="messages-panel-head"><div><strong>Твои переписки</strong><span>{chats.length} {chats.length === 1 ? 'чат' : chats.length > 1 && chats.length < 5 ? 'чата' : 'чатов'}</span></div><div className="private-label"><ShieldCheck size={14}/> Приватное общение</div></div>
      {loading ? <div className="chat-skeleton-list"><div/><div/><div/></div> : error ? <div className="panel-error">{error} <Link href="/sign-in">Войти</Link></div> : chats.length ? <div className="chat-list">{chats.map((chat) => <Link href={`/messages/${chat.id}`} key={chat.id} className="chat-list-row"><span className="chat-avatar"><UserRound size={19}/></span><span className="chat-list-copy"><strong>{chat.participantName}</strong><small>{chat.requestTitle}</small><em>{chat.lastMessage}</em></span><span className="chat-list-meta"><small>{formatWhen(chat.lastMessageAt)}</small><ArrowRight size={17}/></span></Link>)}</div> : <div className="messages-empty"><div className="messages-empty-icon"><MessageCircle size={28}/></div><h3>Здесь пока тихо</h3><p>Когда кто-то откликнется на твою заявку или ты откликнешься на чужую, здесь появится чат.</p><Link className="button button-primary" href="/">Открыть доску заявок <ArrowRight size={16}/></Link></div>}
    </div>
    <div className="messages-disclaimer"><ShieldCheck size={18}/><p><strong>Важное о приватности</strong><br/>Чаты доступны только участникам переписки и администраторам школы. Администраторы могут читать сообщения для модерации. Не отправляй личные контакты и конфиденциальную информацию.</p></div>
  </main>
}
