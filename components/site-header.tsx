'use client'
import Link from 'next/link'
<<<<<<< HEAD
import { Search, Plus } from 'lucide-react'
export function SiteHeader() { return <header className="site-header"><div className="shell header-inner"><Link href="/" className="brand"><span className="brand-symbol"><Search size={19}/></span><span>WhereIsMyStuff<span className="brand-q">?</span></span></Link><nav aria-label="Главная навигация"><Link href="/">Каталог</Link><Link href="/account">Мои находки</Link><Link href="/admin">Модерация</Link></nav><div className="header-actions"><Link className="text-link" href="/sign-in">Войти</Link><Link className="primary small" href="/items/new"><Plus size={17}/> Добавить находку</Link></div></div></header> }
=======
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Search, Plus } from 'lucide-react'

type User = { username: string; role: 'user' | 'admin' }

export function SiteHeader() {
  const [user, setUser] = useState<User | null>(null)
  const [checked, setChecked] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    let active = true
    fetch('/api/me', { cache: 'no-store' }).then(async (res) => {
      if (!active) return
      if (!res.ok) setUser(null)
      else {
        const data = await res.json()
        setUser(data.user)
      }
    }).catch(() => setUser(null)).finally(() => { if (active) setChecked(true) })
    return () => { active = false }
  }, [pathname])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.push('/')
    router.refresh()
  }

  return <header className="site-header"><div className="shell header-inner">
    <Link href="/" className="brand"><span className="brand-symbol"><Search size={19}/></span><span>WhereIsMyStuff<span className="brand-q">?</span></span></Link>
    <nav aria-label="Главная навигация"><Link href="/">Каталог</Link>{user && <Link href="/account">Мои находки</Link>}{user?.role === 'admin' && <Link href="/admin">Модерация</Link>}</nav>
    <div className="header-actions">
      {user ? <><span className="text-link">{user.username}</span><button type="button" className="text-link logout-link" onClick={logout}>Выйти</button></> : <Link className="text-link" href="/sign-in">{checked ? 'Войти' : 'Аккаунт'}</Link>}
      <Link className="primary small" href={user ? '/items/new' : '/sign-in'}><Plus size={17}/> Добавить находку</Link>
    </div>
  </div></header>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
