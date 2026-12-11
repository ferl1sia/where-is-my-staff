'use client'
import { useEffect, useState } from 'react'
import { Catalog } from '@/components/catalog'
import { demoItems, readItems } from '@/lib/demo-store'
export default function Page(){ const [items,setItems]=useState(demoItems); useEffect(()=>setItems(readItems()),[]); return <main className="shell"><Catalog items={items}/></main> }
