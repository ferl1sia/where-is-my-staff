'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, ImagePlus, Info, MapPin, PackagePlus, ShieldCheck, Trash2 } from 'lucide-react'
import { categories } from '@/lib/categories'

export default function NewRequestPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<string>(categories[0])
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [lostDate, setLostDate] = useState(new Date().toISOString().slice(0, 10))
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const submissionKey = useRef<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  function updatePhoto(event: ChangeEvent<HTMLInputElement>) {
    const nextPhoto = event.target.files?.[0] ?? null
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    if (nextPhoto && nextPhoto.size > 5 * 1024 * 1024) {
      setPhoto(null); setPhotoPreview(''); event.target.value = ''; setError('Фотография должна быть не больше 5 МБ.'); return
    }
    if (nextPhoto && !['image/jpeg', 'image/png', 'image/webp'].includes(nextPhoto.type)) {
      setPhoto(null); setPhotoPreview(''); event.target.value = ''; setError('Поддерживаются только JPG, PNG и WEBP.'); return
    }
    setPhoto(nextPhoto)
    setPhotoPreview(nextPhoto ? URL.createObjectURL(nextPhoto) : '')
    setError('')
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(null)
    setPhotoPreview('')
    if (photoInputRef.current) photoInputRef.current.value = ''
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    if (!photo) { setError('Добавь фотографию вещи — без неё заявку нельзя отправить.'); return }
    inFlight.current = true
    setError('')
    setBusy(true)
    const currentSubmissionKey = submissionKey.current ?? sessionStorage.getItem('wims-request-submission-key') ?? window.crypto.randomUUID()
    submissionKey.current = currentSubmissionKey
    sessionStorage.setItem('wims-request-submission-key', currentSubmissionKey)

    const formData = new FormData()
    formData.set('title', title)
    formData.set('category', category)
    formData.set('description', description)
    formData.set('location', location)
    formData.set('lostDate', lostDate)
    if (photo) formData.set('photo', photo)

    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Idempotency-Key': currentSubmissionKey },
        body: formData,
      })
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 401) throw new Error('Войдите в аккаунт, чтобы создать заявку.')
        throw new Error(data.error || 'Не удалось создать заявку.')
      }
      submissionKey.current = null
      sessionStorage.removeItem('wims-request-submission-key')
      router.push(`/requests/${data.request.id}`)
      router.refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Произошла ошибка. Попробуйте ещё раз.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <main className="page-container form-page">
      <Link href="/" className="back-link"><ArrowLeft size={16}/> На главную</Link>
      <div className="form-layout">
        <section className="form-main">
          <div className="eyebrow eyebrow-dark">НОВАЯ ЗАЯВКА</div>
          <h1>Что ты потерял?</h1>
          <p className="form-intro">Опиши вещь и приложи фотографию. Без фото заявка не отправится. Сначала её проверит модератор, затем она появится в общем поиске.</p>
          <form className="app-form" onSubmit={submit}>
            <label className="field-label">Как называется вещь?
              <input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={100} required placeholder="Например, чёрный рюкзак с нашивкой"/>
              <small>Короткое название, по которому вещь легко узнать.</small>
            </label>
            <label className="field-label">Категория
              <select value={category} onChange={(event) => setCategory(event.target.value)} required>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label className="field-label">Опиши вещь
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} minLength={10} maxLength={1500} required rows={5} placeholder="Цвет, форма, отличительные детали. Не указывай личные данные."/>
              <small>{description.length}/1500 символов</small>
            </label>

            <div className="field-label photo-field">
              <span>Фотография вещи <span className="required-label">обязательно</span></span>
              <label className="photo-upload-control" htmlFor="request-photo">
                <span className="photo-upload-icon"><ImagePlus size={21}/></span>
                <span className="photo-upload-copy"><strong>{photo ? 'Заменить фотографию' : 'Добавить фотографию'}</strong><small>JPG, PNG или WEBP · до 5 МБ</small></span>
                <span className="photo-upload-action">Выбрать файл</span>
                <input id="request-photo" ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={updatePhoto} aria-required="true"/>
              </label>
              {photoPreview && <div className="photo-preview-wrap">
                <img className="photo-preview-image" src={photoPreview} alt="Предпросмотр фотографии потерянной вещи"/>
                <div className="photo-preview-info"><strong>{photo?.name}</strong><small>{photo ? `${(photo.size / 1024 / 1024).toFixed(2)} МБ` : ''}</small></div>
                <button className="photo-remove-button" type="button" onClick={removePhoto} aria-label="Удалить фотографию"><Trash2 size={17}/></button>
              </div>}
            </div>

            <div className="field-row">
              <label className="field-label">Где потерял(а)?
                <span className="input-with-icon"><MapPin size={17}/><input value={location} onChange={(event) => setLocation(event.target.value)} minLength={3} maxLength={120} required placeholder="Например, библиотека"/></span>
                <small>Укажи общее место в школе.</small>
              </label>
              <label className="field-label date-field">Когда?
                <input type="date" value={lostDate} onChange={(event) => setLostDate(event.target.value)} max={new Date().toISOString().slice(0, 10)} required/>
              </label>
            </div>
            {error && <div className="form-error" role="alert">{error} {error.includes('Войдите') && <Link href="/sign-in">Войти</Link>}</div>}
            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={busy || !photo}>{busy ? 'Отправляем…' : 'Отправить на проверку'} <ArrowRight size={17}/></button>
              <span>В общий поиск заявка попадёт после одобрения модератором.</span>
            </div>
          </form>
        </section>
        <aside className="form-aside">
          <div className="aside-card aside-guide"><div className="aside-icon"><PackagePlus size={21}/></div><h3>Что будет дальше?</h3>
            <div className="guide-step"><span>1</span><p><strong>Проверка заявки</strong><small>Модератор проверит описание и фотографию.</small></p></div>
            <div className="guide-step"><span>2</span><p><strong>Публикация на доске</strong><small>После одобрения другие школьники увидят заявку.</small></p></div>
            <div className="guide-step"><span>3</span><p><strong>Отклик и чат</strong><small>Нашедший сможет написать тебе и договориться о передаче.</small></p></div>
          </div>
          <div className="aside-card aside-safety"><ShieldCheck size={20}/><div><strong>Сохраняй приватность</strong><p>Не публикуй номер телефона, адрес, пароли или другие личные данные. Обсуждай передачу вещи только в чате.</p></div></div>
          <div className="aside-note"><Info size={15}/> Закрыть заявку можно в любой момент — даже если уже появились отклики.</div>
        </aside>
      </div>
    </main>
  )
}
