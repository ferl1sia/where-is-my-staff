import type { PublicItem } from './catalog'

const KEY = 'wims-demo-items-v1'
export const demoItems: PublicItem[] = [
 { id:'demo-1', title:'Синяя бутылка для воды', category:'Другое', color:'Синий', brand:null, description:'Бутылка найдена после уроков.', location:'Спортивный зал', foundDate:'2026-12-10', createdAt:'2026-12-10T12:00:00.000Z', imageUrls:[], status:'approved' },
 { id:'demo-2', title:'Пенал в клетку', category:'Канцелярия', color:'Серый', brand:null, description:'Тканевый пенал, внутри несколько ручек.', location:'Кабинет 204', foundDate:'2026-12-09', createdAt:'2026-12-09T10:00:00.000Z', imageUrls:[], status:'approved' },
]
export function readItems(): PublicItem[] { if (typeof window === 'undefined') return demoItems; try { const raw=localStorage.getItem(KEY); return raw ? JSON.parse(raw) as PublicItem[] : demoItems } catch { return demoItems } }
export function writeItems(items: PublicItem[]) { localStorage.setItem(KEY, JSON.stringify(items)) }
