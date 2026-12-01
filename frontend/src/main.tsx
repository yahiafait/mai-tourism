import {useEffect,useState} from 'react'
import {BrowserRouter} from 'react-router-dom'
import {QueryClientProvider} from '@tanstack/react-query'
import {restore,setToken} from './api'
import {client} from './app/query'
import {Layout} from './app/Layout'
import {Busy} from './components/feedback'
import {LocaleProvider,type Locale} from './i18n'

function App(){
 const [ready,setReady]=useState(false)
 useEffect(()=>{void restore().catch(()=>setToken('')).finally(()=>setReady(true))},[])
 return ready?<Layout/>:<Busy/>
}
export default function WebApp({initialLocale='fr'}:{initialLocale?:Locale}){return <LocaleProvider initialLocale={initialLocale}><QueryClientProvider client={client}><BrowserRouter><App/></BrowserRouter></QueryClientProvider></LocaleProvider>}
