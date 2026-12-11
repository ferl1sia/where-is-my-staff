'use client'
import Link from 'next/link'
import { Search, Plus } from 'lucide-react'
export function SiteHeader() { return <header className="site-header"><div className="shell header-inner"><Link href="/" className="brand"><span className="brand-symbol"><Search size={19}/></span><span>WhereIsMyStuff<span className="brand-q">?</span></span></Link><nav aria-label="Главная навигация"><Link href="/">Каталог</Link><Link href="/account">Мои находки</Link><Link href="/admin">Модерация</Link></nav><div className="header-actions"><Link className="text-link" href="/sign-in">Войти</Link><Link className="primary small" href="/items/new"><Plus size={17}/> Добавить находку</Link></div></div></header> }
