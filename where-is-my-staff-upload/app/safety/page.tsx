import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Flag, MessageCircle, ShieldCheck } from 'lucide-react'

export default function SafetyPage() {
  return <main className="page-container safety-page">
    <Link href="/" className="back-link"><ArrowLeft size={16}/> На главную</Link>
    <div className="safety-header"><div className="safety-icon large"><ShieldCheck size={28}/></div><div className="eyebrow eyebrow-dark">ПРАВИЛА СЕРВИСА</div><h1>Общение и возврат вещей</h1><p>Несколько простых правил для переписки и передачи найденной вещи.</p></div>
    <div className="safety-rules">
      <div><CheckCircle2 size={19}/><p><strong>Оставайся на платформе</strong><span>Обсуждай детали в чате сайта. Не сообщай номер телефона, домашний адрес, пароли или личные аккаунты.</span></p></div>
      <div><CheckCircle2 size={19}/><p><strong>Встречайтесь на перемене</strong><span>Договоритесь о передаче вещи на перемене на 1 этаже школы.</span></p></div>
      <div><Flag size={19}/><p><strong>Пожаловаться на чат</strong><span>Если собеседник нарушает правила, открой переписку и отправь жалобу. Администратор рассмотрит обращение и при необходимости примет меры.</span></p></div>
      <div><MessageCircle size={19}/><p><strong>Учитывай модерацию</strong><span>Администраторы могут просматривать переписки и жалобы для проверки спорных ситуаций. Действия по жалобам доступны только команде модерации.</span></p></div>
    </div>
  </main>
}
