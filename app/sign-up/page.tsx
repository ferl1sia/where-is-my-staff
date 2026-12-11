<<<<<<< HEAD
'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function SignUp() {
  const [step, setStep] = useState<'form' | 'verify'>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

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
