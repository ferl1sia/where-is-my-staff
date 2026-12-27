'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bell, Check, LogOut, MessageCircle, ShieldCheck, UserRound, X } from 'lucide-react'
import type { AppNotification, SafeUser } from '@/lib/catalog'

export default function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<SafeUser | null>(null)
  const [ready, setReady] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [toastNotification, setToastNotification] = useState<AppNotification | null>(null)
  const knownNotifications = useRef<Set<string>>(new Set())
  const notificationBootstrapped = useRef(false)

  useEffect(() => {
    let live = true
    fetch('/api/me', { cache: 'no-store' }).then(async (response) => {
      const data = await response.json()
      if (live) setUser(data.user ?? null)
    }).catch(() => { if (live) setUser(null) }).finally(() => { if (live) setReady(true) })
    return () => { live = false }
  }, [pathname])

  useEffect(() => {
    if (!user) { setNotifications([]); setUnread(0); knownNotifications.current = new Set(); notificationBootstrapped.current = false; setToastNotification(null); return }
    let live = true
    const loadNotifications = async () => {
      try {
        const response = await fetch('/api/notifications', { cache: 'no-store' })
        if (!response.ok) return
        const data = await response.json()
        if (live) {
          const incoming = (data.notifications ?? []) as AppNotification[]
          if (notificationBootstrapped.current) {
            const fresh = incoming.find((item) => !knownNotifications.current.has(item.id))
            if (fresh) {
              setToastNotification(fresh)
              window.setTimeout(() => setToastNotification((current) => current?.id === fresh.id ? null : current), 5500)
            }
          }
          knownNotifications.current = new Set(incoming.map((item) => item.id))
          notificationBootstrapped.current = true
          setNotifications(incoming)
          setUnread(data.unread ?? 0)
        }
      } catch { /* temporary network interruption; retry on the next poll */ }
    }
    void loadNotifications()
    const timer = window.setInterval(loadNotifications, 4000)
    return () => { live = false; window.clearInterval(timer) }
  }, [user?.id])

  async function openNotification(notification: AppNotification) {
    if (!notification.readAt) {
      await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: notification.id }) }).catch(() => undefined)
      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item))
      setUnread((count) => Math.max(0, count - 1))
    }
    setNotificationsOpen(false)
    router.push(notification.href)
    const tab = new URL(notification.href, window.location.origin).searchParams.get('tab')
    if (notification.href.startsWith('/admin') && tab) window.setTimeout(() => window.dispatchEvent(new CustomEvent('wims-admin-tab', { detail: tab })), 80)
  }

  async function markAllRead() {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ all: true }) }).catch(() => undefined)
    setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })))
    setUnread(0)
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
    setUser(null)
    router.push('/')
    router.refresh()
  }

  const active = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href))

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="where is my staff? — главная">
          <span className="brand-mark" aria-hidden="true">w.</span>
          <span className="brand-copy"><strong>where is my staff?</strong></span>
        </Link>
        {toastNotification && <button type="button" className="notification-toast" onClick={() => void openNotification(toastNotification)}>
          <span className={`notification-type type-${toastNotification.type}`}/><span><strong>{toastNotification.title}</strong><small>{toastNotification.body}</small></span><X size={14} onClick={(event) => { event.preventDefault(); event.stopPropagation(); setToastNotification(null) }}/>
        </button>}
        <nav className="main-nav" aria-label="Главная навигация">
          <Link className={active('/') ? 'nav-link active' : 'nav-link'} href="/">Поиск вещей</Link>
          {user && <Link className={active('/account') ? 'nav-link active' : 'nav-link'} href="/account">Мои заявки</Link>}
          {user && <Link className={active('/messages') ? 'nav-link active' : 'nav-link'} href="/messages"><MessageCircle size={16}/> Сообщения</Link>}
          {user?.role === 'admin' && <Link className={active('/admin') ? 'nav-link active admin-nav' : 'nav-link admin-nav'} href="/admin"><ShieldCheck size={16}/> Админ</Link>}
        </nav>
        <div className="header-actions">
          {user && <div className="notification-wrap">
            <button type="button" className={`notification-bell ${notificationsOpen ? 'is-open' : ''}`} aria-label="Уведомления" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>
              <Bell size={18}/>{unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
            </button>
            {notificationsOpen && <div className="notification-popover">
              <div className="notification-popover-head"><div><strong>Уведомления</strong><small>{unread ? `${unread} новых` : 'Всё прочитано'}</small></div><div className="notification-head-actions">{unread > 0 && <button type="button" onClick={markAllRead} title="Отметить всё прочитанным"><Check size={15}/></button>}<button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Закрыть"><X size={15}/></button></div></div>
              <div className="notification-list">{notifications.length ? notifications.map((item) => <button type="button" key={item.id} className={`notification-item ${!item.readAt ? 'unread' : ''}`} onClick={() => void openNotification(item)}><span className={`notification-type type-${item.type}`}/><span className="notification-item-copy"><strong>{item.title}</strong><small>{item.body}</small><time>{new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(item.createdAt))}</time></span></button>) : <div className="notification-empty">Новых уведомлений пока нет.</div>}</div>
            </div>}
          </div>}
          {!ready ? <span className="header-loading" /> : user ? (
            <>
              <Link href="/account" className="user-chip"><span className="avatar-small"><UserRound size={15}/></span><span>{user.username}</span></Link>
              <button className="icon-button" type="button" title="Выйти" aria-label="Выйти" onClick={signOut}><LogOut size={17}/></button>
            </>
          ) : (
            <>
              <Link className="header-login" href="/sign-in">Войти</Link>
              <Link className="button button-small" href="/sign-up">Создать аккаунт</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
