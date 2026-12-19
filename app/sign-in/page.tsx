<<<<<<< HEAD
import Link from 'next/link'
export default function SignIn(){return <main className="shell narrow page"><p className="kicker">ДЕМО-ИНТЕРФЕЙС</p><h1>Войти</h1><div className="form-surface"><p>Форма авторизации будет подключена backend-разработчиком.</p><p><Link className="inline-link" href="/sign-up">Перейти к регистрации</Link></p></div></main>}
=======
'use client'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function SignIn() {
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

  return <main className="shell narrow page"><p className="kicker">АККАУНТ WHEREISMYSTUFF?</p><h1>Войти</h1><p className="page-intro">Войдите, чтобы управлять своими публикациями.</p><div className="form-surface"><form className="form-stack" onSubmit={submit}>
    <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com"/></label>
    <label>Пароль<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ваш пароль"/></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
  </form><p className="help" style={{ marginTop: 18 }}>Нет аккаунта? <Link className="inline-link" href="/sign-up">Зарегистрироваться</Link></p><p className="help" style={{ marginTop: 10 }}>Не подтвердили email? <Link className="inline-link" href="/sign-up">Вернуться к регистрации и запросить код</Link></p></div></main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
