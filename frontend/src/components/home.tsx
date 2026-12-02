import {useEffect,useState} from 'react'
import {useMutation} from '@tanstack/react-query'
import {ChevronLeft,ChevronRight} from 'lucide-react'
import {Link,useSearchParams} from 'react-router-dom'
import {api} from '../api'
import {Message} from './feedback'
import {useLocale} from '../i18n'

export type Testimonial={id:string;title:string;description:string}

export function TestimonialCarousel({items}:{items:Testimonial[]}) {
 const {t}=useLocale()
 const [index,setIndex]=useState(0)
 if(!items.length)return null
 const current=items[index%items.length]
 return <div className="testimonial-carousel" role="region" aria-roledescription="carousel" aria-label={t('approvedTestimonials')}>
  <figure className="testimonial-quote" aria-live="polite" aria-atomic="true" lang="fr"><blockquote>“{current.description}”</blockquote><figcaption>{current.title}</figcaption></figure>
  {items.length>1&&<div className="testimonial-controls"><button className="btn secondary small" type="button" aria-label={t('testimonialPrevious')} onClick={()=>setIndex((index+items.length-1)%items.length)}><ChevronLeft size={18}/></button><span aria-live="off">{index+1} / {items.length}</span><button className="btn secondary small" type="button" aria-label={t('testimonialNext')} onClick={()=>setIndex((index+1)%items.length)}><ChevronRight size={18}/></button></div>}
 </div>
}

const storageKey='mai_newsletter_unsubscribe'

export function NewsletterForm() {
 const {t}=useLocale()
 const [email,setEmail]=useState('')
 const [consent,setConsent]=useState(false)
 const [previousToken,setPreviousToken]=useState('')
 useEffect(()=>{try{setPreviousToken(localStorage.getItem(storageKey)||'')}catch{}},[])
 const mutation=useMutation({mutationFn:async()=>{
  const response=await api.post<{ok:boolean}>('/newsletter',{email:email.trim(),consent})
  return response.data
 },onSuccess:()=>{
  setConsent(false)
 }})
 return <form className="newsletter-form" onSubmit={event=>{event.preventDefault();mutation.mutate()}}>
  <div className="newsletter-fields"><label>{t('newsletterEmail')}<input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label><button className="btn" disabled={mutation.isPending||!consent}>{mutation.isPending?t('newsletterRegistering'):t('newsletterRegister')}</button></div>
  <label className="check newsletter-consent"><input type="checkbox" required checked={consent} onChange={event=>setConsent(event.target.checked)}/><span>{t('newsletterConsent')}</span></label>
  {mutation.isSuccess&&<p className="success" role="status">{t('newsletterSuccess')}</p>}
  {previousToken&&<Link className="textlink" to={'/newsletter/desinscription?token='+previousToken}>{t('unsubscribe')}</Link>}
  <Message error={mutation.error}/>
 </form>
}

export function NewsletterConfirm() {
 const {t}=useLocale()
 const [params]=useSearchParams()
 const token=params.get('token')||''
 const mutation=useMutation({mutationFn:()=>api.post('/newsletter/confirm',{token})})
 return <section className="wrap section unsubscribe"><h1>{t('newsletterConfirmTitle')}</h1><p>{t('newsletterConfirmText')}</p>
  {/^[a-f0-9]{64}$/.test(token)?<button className="btn" disabled={mutation.isPending||mutation.isSuccess} onClick={()=>mutation.mutate()}>{t('newsletterConfirmAction')}</button>:<p className="notice" role="alert">{t('newsletterConfirmInvalid')}</p>}
  {mutation.isSuccess&&<p className="success" role="status">{t('newsletterConfirmSuccess')}</p>}
  <Message error={mutation.error}/>
 </section>
}

export function NewsletterUnsubscribe() {
 const {t}=useLocale()
 const [params]=useSearchParams()
 const token=params.get('token')||''
 const mutation=useMutation({mutationFn:()=>api.post('/newsletter/unsubscribe',{token}),onSuccess:()=>{
  try{if(localStorage.getItem(storageKey)===token)localStorage.removeItem(storageKey)}catch{}
 }})
 return <section className="wrap section unsubscribe"><h1>{t('unsubscribeTitle')}</h1><p>{t('unsubscribeText')}</p>
  {token.length===64?<button className="btn" disabled={mutation.isPending||mutation.isSuccess} onClick={()=>mutation.mutate()}>{t('unsubscribeConfirm')}</button>:<p className="notice" role="alert">{t('unsubscribeInvalid')}</p>}
  {mutation.isSuccess&&<p className="success" role="status">{t('unsubscribeSuccess')}</p>}
  <Message error={mutation.error}/>
 </section>
}
