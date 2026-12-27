'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, PackageSearch, ShieldCheck } from 'lucide-react'

export default function SignUpPage() {
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'verify'>('form')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice('')
    if (password !== confirmPassword) { setError('Пароли не совпадают.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, email, password, confirmPassword }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось создать аккаунт.')
      if (!data.verificationRequired) { router.push('/account'); router.refresh(); return }
      setNotice(data.message || 'Код отправлен на почту.')
      setStep('verify')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const response = await fetch('/api/auth/verify-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось подтвердить email.')
      router.push('/account'); router.refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  async function resend() {
    setError(''); setNotice(''); setBusy(true)
    try {
      const response = await fetch('/api/auth/resend-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось отправить код.')
      setNotice(data.message || 'Проверь почту.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  return <main className="auth-page page-container">
    <div className="auth-card">
      <div className="auth-symbol"><PackageSearch size={25}/></div>
      {step === 'form' ? <>
        <div className="eyebrow eyebrow-dark">ТВОЙ ШКОЛЬНЫЙ АККАУНТ</div><h1>Создать аккаунт</h1><p className="auth-lead">Чтобы оставлять заявки, откликаться и общаться в чате.</p>
        <form className="app-form auth-form" onSubmit={register}>
          <label className="field-label">Как тебя называть?<input value={username} onChange={(event) => setUsername(event.target.value)} required minLength={2} maxLength={40} placeholder="Имя или ник" autoComplete="nickname"/></label>
          <label className="field-label">Школьный email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="name@school.ru" autoComplete="email"/></label>
          <label className="field-label">Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={72} placeholder="Минимум 8 символов" autoComplete="new-password"/></label>
          <label className="field-label">Повтори пароль<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} maxLength={72} placeholder="Ещё раз пароль" autoComplete="new-password"/></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-primary button-full" disabled={busy}>{busy ? 'Создаём аккаунт…' : 'Зарегистрироваться'} <ArrowRight size={17}/></button>
        </form>
        <div className="auth-switch">Уже есть аккаунт? <Link href="/sign-in">Войти</Link></div>
      </> : <>
        <button className="back-link auth-back" type="button" onClick={() => {setStep('form');setError('')}}><ArrowLeft size={15}/> Назад</button>
        <div className="eyebrow eyebrow-dark">ПОСЛЕДНИЙ ШАГ</div><h1>Проверь почту</h1><p className="auth-lead">Введи шестизначный код, отправленный на <strong>{email}</strong>.</p>
        {notice && <div className="form-success"><Mail size={16}/>{notice}</div>}
        <form className="app-form auth-form" onSubmit={verify}>
          <label className="field-label">Код подтверждения<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} minLength={6} maxLength={6} required placeholder="000000"/></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-primary button-full" disabled={busy || code.length !== 6}>{busy ? 'Проверяем…' : 'Подтвердить email'} <CheckCircle2 size={17}/></button>
        </form>
        <div className="auth-switch">Не пришёл код? <button type="button" onClick={resend} disabled={busy}>Отправить ещё раз</button></div>
        <p className="auth-dev-note"><ShieldCheck size={14}/> В локальном режиме без Gmail SMTP код появится в терминале, где запущен сервер.</p>
      </>}
    </div>
  </main>
}
