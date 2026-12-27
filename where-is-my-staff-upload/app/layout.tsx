import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import './globals.css'
import SiteHeader from '@/components/site-header'

export const metadata: Metadata = {
  title: 'where is my staff? — поиск потерянных вещей',
  description: 'Школьная доска заявок о потерянных вещах и чаты для связи.',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <SiteHeader />
        <div className="app-content">{children}</div>
        <footer className="site-footer">
          <div className="footer-inner">
            <span>© {new Date().getFullYear()} where is my staff?</span>
            <Link href="/safety">Правила и жалобы</Link>
          </div>
        </footer>
      </body>
    </html>
  )
}
