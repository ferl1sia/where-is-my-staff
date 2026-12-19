<<<<<<< HEAD
import { DemoItemForm } from '@/components/demo-item-form'
export default function NewItem(){return <main className="shell narrow page"><p className="kicker">НОВАЯ ПУБЛИКАЦИЯ</p><h1>Добавить находку</h1><p className="page-intro">Демонстрационная форма. Публикация сохранится локально в браузере.</p><div className="form-surface"><DemoItemForm/></div></main>}
=======
import Link from 'next/link'
import { ItemForm } from '@/components/item-form'

export default function NewItem() {
  return <main className="shell narrow page"><p className="kicker">НОВАЯ ПУБЛИКАЦИЯ</p><h1>Добавить находку</h1><p className="page-intro">Опишите найденную вещь и отправьте её на проверку школьному администратору.</p><div className="form-surface"><ItemForm/><p className="help" style={{ marginTop: 18 }}>Для публикации нужен подтверждённый аккаунт. <Link className="inline-link" href="/sign-in">Войти</Link></p></div></main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
