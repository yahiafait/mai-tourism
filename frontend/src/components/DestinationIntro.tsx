import {useEffect,useRef,useState} from 'react'
import {useLocale} from '../i18n'

const scenes=[
 {name:'AGADIR',image:'/images/destinations/agadir-kasbah.webp'},
 {name:'GRENADE',image:'/images/destinations/grenade-alhambra.webp'},
 {name:'ITALIE',image:'/images/destinations/italie-cinque-terre.webp'},
] as const

export function DestinationIntro(){
 const {locale}=useLocale()
 const [visible,setVisible]=useState(()=>{
  if(typeof window==='undefined')return false
  try{return (!window.sessionStorage.getItem('mai-intro-seen')||new URLSearchParams(window.location.search).has('intro'))&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return true}
 })
 const [index,setIndex]=useState(0)
 const [paused,setPaused]=useState(false)
 const [tabVisible,setTabVisible]=useState(()=>typeof document==='undefined'||!document.hidden)
 const pauseRef=useRef<HTMLButtonElement>(null)
 const skipRef=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
  if(!visible)return
  const oldOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  const onVisibility=()=>setTabVisible(!document.hidden)
  const onKeyDown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();finish()}
   if(event.key!=='Tab')return
   const first=pauseRef.current,last=skipRef.current
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
  }
  document.addEventListener('visibilitychange',onVisibility)
  document.addEventListener('keydown',onKeyDown)
  skipRef.current?.focus()
  return ()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('visibilitychange',onVisibility);document.removeEventListener('keydown',onKeyDown)}
 },[visible])
 useEffect(()=>{
  if(!visible||paused||!tabVisible)return
  const timer=window.setTimeout(()=>{
   if(index<scenes.length-1)setIndex(index+1)
   else finish()
  },1350)
  return ()=>window.clearTimeout(timer)
 },[visible,paused,tabVisible,index])
 function finish(){
  try{window.sessionStorage.setItem('mai-intro-seen','1')}catch{}
  setVisible(false)
 }
 if(!visible)return null
 return <div className="destination-intro" role="dialog" aria-modal="true" aria-label={locale==='en'?'Destination introduction':'Présentation des destinations'}>
  <div className="destination-intro-stage">
   {scenes.map((scene,i)=><div key={scene.name} className={'destination-intro-scene'+(i===index?' is-current':i===index-1?' is-previous':'')} style={{backgroundImage:`url('${scene.image}')`}} aria-hidden={i!==index}><strong>{scene.name}</strong></div>)}
   <div className="destination-intro-top"><span className="destination-intro-logo"><img src="/images/logo-color.png" alt="MAI Tourisme" width="210" height="48"/></span><div className="destination-intro-actions"><button ref={pauseRef} type="button" aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?(locale==='en'?'Resume':'Reprendre'):(locale==='en'?'Pause':'Pause')}</button><button ref={skipRef} type="button" onClick={finish}>{locale==='en'?'Skip':'Passer'}</button></div></div>
   <div className="destination-intro-bottom"><span aria-live="polite">{String(index+1).padStart(2,'0')} / 03</span><div className="destination-intro-track" aria-hidden="true">{scenes.map((scene,i)=><span key={scene.name} className={i<=index?'is-done':''}/>)}</div></div>
  </div>
 </div>
}
