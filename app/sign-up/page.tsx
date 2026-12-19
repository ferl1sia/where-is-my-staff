<<<<<<< HEAD
<<<<<<< HEAD
'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function SignUp() {
=======
'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function SignUp() {
  const router = useRouter()
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
  const [step, setStep] = useState<'form' | 'verify'>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
<<<<<<< HEAD

  function submitRegistration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) return setError('Пароль должен содержать минимум 8 символов.')
    if (password !== confirm) return setError('Пароли не совпадают.')
    setStep('verify')
  }

  function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('Проверка кода пока не подключена. Это визуальный экран для будущей интеграции с backend.')
  }

  return (
    <main className="shell narrow page">
      <p className="kicker">АККАУНТ WHEREISMYSTUFF?</p>
      {step === 'form' ? (
        <>
          <h1>Создать аккаунт</h1>
          <p className="page-intro">Зарегистрируйтесь, чтобы публиковать находки и следить за их статусом.</p>
          <div className="form-surface">
            <form className="form-stack" onSubmit={submitRegistration}>
              <label>Имя пользователя
                <input value={name} onChange={e => setName(e.target.value)} required minLength={2} placeholder="Как к вам обращаться" />
              </label>
              <label>Email
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@gmail.com" />
              </label>
              <label>Пароль
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} placeholder="Минимум 8 символов" />
              </label>
              <label>Повторите пароль
                <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={8} placeholder="Введите пароль ещё раз" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="primary" type="submit">Продолжить</button>
            </form>
            <p className="help" style={{marginTop:18}}>Уже есть аккаунт? <Link className="inline-link" href="/sign-in">Войти</Link></p>
          </div>
        </>
      ) : (
        <>
          <button className="back-link" type="button" onClick={() => {setStep('form'); setError('')}}><ArrowLeft size={16}/> Назад к регистрации</button>
          <h1>Подтвердите email</h1>
          <p className="page-intro">Мы должны отправить письмо с кодом подтверждения на <strong>{email}</strong>.</p>
          <div className="form-surface">
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:20}}>
              <span className="brand-symbol"><Mail size={20}/></span>
              <div><h2 style={{margin:0}}>Проверьте почту</h2><p className="help">Введите код из письма, чтобы подтвердить аккаунт.</p></div>
            </div>
            <form className="form-stack" onSubmit={submitCode}>
              <label>Код подтверждения
                <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} required minLength={6} maxLength={6} placeholder="000000" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="primary" type="submit"><CheckCircle2 size={17}/> Подтвердить email</button>
            </form>
            <p className="help" style={{marginTop:18}}>Не получили письмо? <button type="button" className="inline-link" onClick={() => setError('Повторная отправка станет доступна после подключения backend и Gmail SMTP.')}>Отправить ещё раз</button></p>
            <p className="help" style={{marginTop:14}}>Демонстрационный интерфейс: письмо и проверка кода пока не работают. Backend-разработчик подключит отправку через Gmail SMTP.</p>
          </div>
        </>
      )}
    </main>
  )
}
=======
import Link from 'next/link'
export default function SignUp(){return <main className="shell narrow page"><p className="kicker">ДЕМО-ИНТЕРФЕЙС</p><h1>Регистрация</h1><div className="form-surface"><p>Регистрация будет подключена backend-разработчиком.</p><p><Link className="inline-link" href="/sign-in">Уже есть аккаунт? Войти</Link></p></div></main>}
>>>>>>> 5280bce5030b633c12321065f01451c8619d1671
=======
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice('')
    if (password !== confirm) return setError('Пароли не совпадают.')
    setBusy(true)
    try {
      const response = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: name, email, password, confirmPassword: confirm }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось зарегистрироваться.')
      if (!data.verificationRequired) { router.push('/account'); router.refresh(); return }
      setNotice(data.message || 'Код отправлен на почту.')
      setStep('verify')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const response = await fetch('/api/auth/verify-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось подтвердить email.')
      router.push('/account'); router.refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  async function resendCode() {
    setError(''); setNotice(''); setBusy(true)
    try {
      const response = await fetch('/api/auth/resend-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Не удалось отправить код.')
      setNotice(data.message || 'Проверьте почту.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Произошла ошибка.') }
    finally { setBusy(false) }
  }

  return <main className="shell narrow page">
    <p className="kicker">АККАУНТ WHEREISMYSTUFF?</p>
    {step === 'form' ? <>
      <h1>Создать аккаунт</h1>
      <p className="page-intro">Зарегистрируйтесь, чтобы публиковать находки и следить за их статусом.</p>
      <div className="form-surface"><form className="form-stack" onSubmit={submitRegistration}>
        <label>Имя пользователя<input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={40} placeholder="Как к вам обращаться"/></label>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@gmail.com"/></label>
        <label>Пароль<input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72} placeholder="Минимум 8 символов"/></label>
        <label>Повторите пароль<input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} maxLength={72} placeholder="Введите пароль ещё раз"/></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Создаём аккаунт…' : 'Продолжить'}</button>
      </form><p className="help" style={{ marginTop: 18 }}>Уже есть аккаунт? <Link className="inline-link" href="/sign-in">Войти</Link></p></div>
    </> : <>
      <button className="back-link" type="button" onClick={() => { setStep('form'); setError(''); setNotice('') }}><ArrowLeft size={16}/> Назад к регистрации</button>
      <h1>Подтвердите email</h1>
      <p className="page-intro">Введите код, отправленный на <strong>{email}</strong>.</p>
      <div className="form-surface"><div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}><span className="brand-symbol"><Mail size={20}/></span><div><h2 style={{ margin: 0 }}>Проверьте почту</h2><p className="help">Код действует 10 минут.</p></div></div>
        {notice && <p className="success" role="status">{notice}</p>}
        <form className="form-stack" onSubmit={submitCode}>
          <label>Код подтверждения<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} placeholder="000000"/></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy || code.length !== 6}>{busy ? 'Проверяем…' : <><CheckCircle2 size={17}/> Подтвердить email</>}</button>
        </form>
        <p className="help" style={{ marginTop: 18 }}>Не получили письмо? <button type="button" className="inline-link" onClick={resendCode} disabled={busy}>Отправить ещё раз</button></p>
        <p className="help" style={{ marginTop: 14 }}>При локальном запуске без Gmail SMTP тестовый код отображается в терминале, где работает backend. Это только режим разработки.</p>
      </div>
    </>}
  </main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
