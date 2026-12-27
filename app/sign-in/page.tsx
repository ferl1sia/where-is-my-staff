'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, PackageSearch } from 'lucide-react'

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось войти.')
      router.push('/account'); router.refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  return <main className="auth-page page-container">
    <div className="auth-card">
      <div className="auth-symbol"><PackageSearch size={25}/></div>
      <div className="eyebrow eyebrow-dark">СНОВА РАДЫ ВИДЕТЬ</div>
      <h1>Войти в аккаунт</h1>
      <p className="auth-lead">Продолжи поиск своей вещи или проверь новые сообщения.</p>
      <form className="app-form auth-form" onSubmit={submit}>
        <label className="field-label">Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="name@school.ru"/></label>
        <label className="field-label">Пароль<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="Твой пароль"/></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Входим…' : 'Войти'} <ArrowRight size={17}/></button>
      </form>
      <div className="auth-switch">Впервые здесь? <Link href="/sign-up">Создать аккаунт</Link></div>

    </div>
  </main>
}
