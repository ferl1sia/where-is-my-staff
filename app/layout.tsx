import type { Metadata, Viewport } from 'next'
import { Manrope } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import './globals.css'
const manrope = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-manrope' })
export const metadata: Metadata = { title: 'WhereIsMyStuff? — школьное бюро находок', description: 'Каталог найденных вещей в вашей школе.' }
export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#13171b' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ru" className="bg-background"><body className={`${manrope.variable} font-sans`}><SiteHeader/>{children}<footer className="site-footer"><div className="shell">WhereIsMyStuff? <span>Школьное бюро находок</span></div></footer></body></html> }
