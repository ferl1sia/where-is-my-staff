import Link from 'next/link'
import { ArrowUpRight, CalendarDays, ImageOff, MapPin, MessageCircle, Tag } from 'lucide-react'
import type { LostRequest } from '@/lib/catalog'

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`)
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date)
}

export default function RequestCard({ request }: { request: LostRequest }) {
  return (
    <Link href={`/requests/${request.id}`} className="request-card">
      <div className="request-card-media">
        {request.photoUrl ? <img className="request-card-image" src={request.photoUrl} alt={`Фотография: ${request.title}`} loading="lazy"/> : <div className="request-card-placeholder"><ImageOff size={25}/><span>Фото не добавлено</span></div>}
        {request.photoUrl && <span className="request-photo-count">Фото вещи</span>}
      </div>
      <div className="request-card-content">
        <div className="request-card-top">
          <span className="category-pill"><Tag size={13}/>{request.category}</span>
          {request.status === 'open' ? <span className="status-pill status-open"><span className="status-dot"/>Ищут</span> : <span className="status-pill status-closed">Закрыта</span>}
        </div>
        <h3>{request.title}</h3>
        <p className="request-excerpt">{request.description}</p>
        <div className="request-meta"><span><MapPin size={14}/>{request.location}</span><span><CalendarDays size={14}/>{formatDate(request.lostDate)}</span></div>
        <div className="request-card-bottom"><span className="request-author">{request.ownerName}</span><span className="response-count"><MessageCircle size={14}/>{request.responseCount} откликов</span><span className="card-arrow"><ArrowUpRight size={17}/></span></div>
      </div>
    </Link>
  )
}
