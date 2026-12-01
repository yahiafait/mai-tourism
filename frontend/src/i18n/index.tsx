'use client'
import {createContext,useContext,useEffect,useState} from 'react'
import {fr} from './fr'
import {en} from './en'

export type Locale='fr'|'en'
export type MessageKey=keyof typeof fr
const dictionaries={fr,en}
const localeContext=createContext<{locale:Locale;setLocale:(value:Locale)=>void;t:(key:MessageKey)=>string}>({locale:'fr',setLocale:()=>{},t:key=>fr[key]})
export function validLocale(value:unknown):Locale{return value==='en'?value:'fr'}
let currentLocale:Locale='fr'
export function formatLocale(){return currentLocale==='fr'?'fr-MA':'en-US'}
export function LocaleProvider({children,initialLocale}:{children:React.ReactNode;initialLocale:Locale}){
 const [locale,setState]=useState<Locale>(initialLocale)
 currentLocale=locale
 function setLocale(value:Locale){setState(value);currentLocale=value;document.cookie=`mai_locale=${value}; Path=/; Max-Age=31536000; SameSite=Lax`}
 useEffect(()=>{currentLocale=locale;document.documentElement.lang=locale;document.documentElement.dir='ltr'},[locale])
 return <localeContext.Provider value={{locale,setLocale,t:key=>dictionaries[locale][key]}}>{children}</localeContext.Provider>
}
export function useLocale(){return useContext(localeContext)}
