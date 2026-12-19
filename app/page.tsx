<<<<<<< HEAD
'use client'
import { useEffect, useState } from 'react'
import { Catalog } from '@/components/catalog'
import { demoItems, readItems } from '@/lib/demo-store'
export default function Page(){ const [items,setItems]=useState(demoItems); useEffect(()=>setItems(readItems()),[]); return <main className="shell"><Catalog items={items}/></main> }
=======
import { Catalog } from '@/components/catalog'
import { getApprovedItems } from '@/lib/server/db'

export const dynamic = 'force-dynamic'

export default function Page() {
  return <main className="shell"><Catalog items={getApprovedItems()} /></main>
}
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
