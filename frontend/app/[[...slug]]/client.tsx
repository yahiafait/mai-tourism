'use client'
import dynamic from 'next/dynamic'
import {useEffect,useState} from 'react'
import type {Locale} from '../../src/i18n'

const WebApp=dynamic(()=>import('../../src/main').then(module=>{
 function LoadedApp({onReady,initialLocale}:{onReady:()=>void;initialLocale:Locale}){
  useEffect(onReady,[onReady])
  return <module.default initialLocale={initialLocale}/>
 }
 return LoadedApp
}),{ssr:false})
export function ClientOnly({fallback,initialLocale}:{fallback:React.ReactNode;initialLocale:Locale}){
 const [ready,setReady]=useState(false)
 return <><div hidden={ready}>{fallback}</div><WebApp onReady={()=>setReady(true)} initialLocale={initialLocale}/></>
}
