import React,{lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Link,NavLink,Route,Routes,useLocation} from 'react-router-dom'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {ArrowRight,Globe2,Headphones,Menu,PhoneCall,X} from 'lucide-react'
import {read} from '../api'
import {homeDefaults,type HomeContent} from '../content'
import {Busy} from '../components/feedback'
import {Intro} from '../components/public'
import {navigation,services} from './config'
import {useLocale,type MessageKey} from '../i18n'

const navKeys:Record<string,MessageKey>={'/':'home','/presentation':'presentation','/destinations':'destinations','/offres':'offers','/actualites':'news','/contact':'contact'}
const serviceKeys:Record<string,MessageKey>={'/billetterie':'tickets','/voyages':'trips','/hadj-omra':'pilgrimage','/evenementiel':'events'}

const Home=lazy(()=>import('../screens/Home').then(module=>({default:module.Home})))
const DestinationCatalogue=lazy(()=>import('../components/destinations').then(module=>({default:module.DestinationCatalogue})))
const DestinationDetail=lazy(()=>import('../components/destinations').then(module=>({default:module.DestinationDetail})))
const NewsletterUnsubscribe=lazy(()=>import('../components/home').then(module=>({default:module.NewsletterUnsubscribe})))
const NewsletterConfirm=lazy(()=>import('../components/home').then(module=>({default:module.NewsletterConfirm})))
const Catalogue=lazy(()=>import('../screens/Catalogue').then(module=>({default:module.Catalogue})))
const Detail=lazy(()=>import('../screens/Catalogue').then(module=>({default:module.Detail})))
const Presentation=lazy(()=>import('../screens/Service').then(module=>({default:module.Presentation})))
const Service=lazy(()=>import('../screens/Service').then(module=>({default:module.Service})))
const Cruises=lazy(()=>import('../screens/Cruises').then(module=>({default:module.Cruises})))
const CruiseDetail=lazy(()=>import('../screens/Cruises').then(module=>({default:module.CruiseDetail})))
const Account=lazy(()=>import('../features/auth/Account').then(module=>({default:module.Account})))
const Admin=lazy(()=>import('../admin').then(module=>({default:module.Admin})))

export function Layout() {
 const {locale,setLocale,t}=useLocale()
 const queryClient=useQueryClient()
 const [open,setOpen]=useState(false)
 const menuRef=useRef<HTMLButtonElement>(null)
 const loc=useLocation()
 const isAdmin=loc.pathname==='/admin'||loc.pathname.startsWith('/admin/')
 const previousPath=useRef(loc.pathname)
 const published=useQuery({queryKey:['home-content'],queryFn:()=>read<HomeContent|null>('/content/home'),enabled:!isAdmin})
 const content=published.data||homeDefaults
 const whats=String(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER||'').replace(/\D/g,'')
 useEffect(()=>{
  setOpen(false);window.scrollTo(0,0);document.title=(navKeys[loc.pathname]?t(navKeys[loc.pathname]):'MAI Tourisme')+' | MAI Tourisme'
  if(previousPath.current!==loc.pathname){document.getElementById('contenu')?.focus();previousPath.current=loc.pathname}
 },[loc.pathname,locale])
 useEffect(()=>{
  if(!open)return
  const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);menuRef.current?.focus()}}
  window.addEventListener('keydown',close)
  return ()=>window.removeEventListener('keydown',close)
 },[open])
 useEffect(()=>{
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const sections=document.querySelectorAll<HTMLElement>('main .section, main .intro, main .band')
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}
  },{threshold:.08,rootMargin:'0px 0px 40px 0px'})
  sections.forEach(section=>{section.classList.add('reveal');observer.observe(section)})
  return ()=>observer.disconnect()
 },[loc.pathname])
 return <>
 <a className="skip" href="#contenu">{t('skip')}</a>
 {!isAdmin&&<><div className="top"><div className="wrap flexline"><span>Maroc Assistance Internationale · Groupe Banque Populaire</span><div className="top-actions"><Link to="/espace-client">{t('customer')} <ArrowRight size={14}/></Link></div></div></div>
  <header><div className="wrap header"><Link to="/" aria-label={t('home')+' MAI Tourisme'}><img width="150" src="/images/logo-color.png" alt="MAI Tourisme"/></Link><Link className="mobile-contact" to="/contact" aria-label={locale==='en'?'Contact the agency':'Contacter l’agence'}><PhoneCall size={20} aria-hidden="true"/></Link><button ref={menuRef} type="button" className="menu" aria-label={open?t('menuClose'):t('menuOpen')} aria-expanded={open} aria-controls="nav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button><nav id="nav" className={open?'open':''} aria-label={t('explore')}>{navigation.map(([,to])=><React.Fragment key={to}><NavLink to={to} end={to==='/'}>{t(navKeys[to])}</NavLink>{to==='/offres'&&<details className="service-menu" key={loc.pathname}><summary className={services.some(service=>service.path===loc.pathname)||loc.pathname.startsWith('/croisieres')?'current':''}>{t('services')}</summary><div className="service-options">{services.map(service=><NavLink key={service.path} to={service.path}>{t(serviceKeys[service.path])}</NavLink>)}<NavLink to="/croisieres">{locale==='en'?'Maritime travel':'Voyages maritimes'}</NavLink></div></details>}</React.Fragment>)}<NavLink className="mobilecta" to="/devis">{t('quote')}</NavLink><div className="language-switch mobile-language-switch" role="group" aria-label={t('language')}><Globe2 size={16} aria-hidden="true"/><button type="button" lang="fr" aria-label="Français" aria-pressed={locale==='fr'} className={locale==='fr'?'active':''} onClick={()=>{setLocale('fr');void queryClient.invalidateQueries()}}>FR</button><button type="button" lang="en" aria-label="English" aria-pressed={locale==='en'} className={locale==='en'?'active':''} onClick={()=>{setLocale('en');void queryClient.invalidateQueries()}}>EN</button></div></nav><div className="language-switch" role="group" aria-label={t('language')}><Globe2 size={16} aria-hidden="true"/><button type="button" lang="fr" aria-label="Français" aria-pressed={locale==='fr'} className={locale==='fr'?'active':''} onClick={()=>{setLocale('fr');void queryClient.invalidateQueries()}}>FR</button><button type="button" lang="en" aria-label="English" aria-pressed={locale==='en'} className={locale==='en'?'active':''} onClick={()=>{setLocale('en');void queryClient.invalidateQueries()}}>EN</button></div><Link className="btn small headercta" to="/devis">{t('quote')}</Link></div></header></>}
 <main id="contenu" tabIndex={-1}><Suspense fallback={<Busy/>}><Routes>
 <Route path="/" element={<Home/>}/><Route path="/presentation" element={<Presentation/>}/>
  <Route path="/destinations" element={<DestinationCatalogue/>}/><Route path="/offres" element={<Catalogue kind="packages"/>}/>
  <Route path="/destinations/:slug" element={<DestinationDetail/>}/><Route path="/offres/:slug" element={<Detail kind="packages"/>}/>
 <Route path="/actualites" element={<Catalogue kind="articles"/>}/><Route path="/actualites/:slug" element={<Detail kind="articles"/>}/>
 {services.map(service=><Route key={service.path} path={service.path} element={<Service title={service.title}/>}/>)}
 <Route path="/croisieres" element={<Cruises/>}/><Route path="/croisieres/:slug" element={<CruiseDetail/>}/>
 <Route path="/devis" element={<Service title="Demander un devis"/>}/><Route path="/contact" element={<Service title="Contact"/>}/>
 <Route path="/espace-client" element={<Account/>}/><Route path="/verification" element={<Account mode="verify-email"/>}/><Route path="/reinitialiser" element={<Account mode="reset-password"/>}/>
  <Route path="/newsletter/confirmation" element={<NewsletterConfirm/>}/><Route path="/newsletter/desinscription" element={<NewsletterUnsubscribe/>}/>
 <Route path="/admin/*" element={<Suspense fallback={<Busy/>}><Admin/></Suspense>}/>
 <Route path="*" element={<Intro label="404" title={t('notFound')} text={t('notFoundText')}/>}/>
 </Routes></Suspense></main>
  {!isAdmin&&<><footer><div className="wrap footergrid"><div><img width="150" src="/images/logo-white.png" alt="MAI Tourisme"/><p>{t('agency')}</p></div><div><h3>{t('explore')}</h3><Link to="/destinations">{t('destinations')}</Link><Link to="/offres">{t('offers')}</Link><Link to="/presentation">{t('presentation')}</Link></div><div><h3>{t('services')}</h3>{services.map(service=><Link key={service.path} to={service.path}>{t(serviceKeys[service.path])}</Link>)}<Link to="/croisieres">{locale==='en'?'Maritime travel':'Voyages maritimes'}</Link></div><div><h3>{t('contactUs')}</h3><p>{content.contactAddress}</p><a href={'mailto:'+content.contactEmail}>{content.contactEmail}</a><Link to="/contact">{t('advisor')}</Link></div></div><div className="wrap copyright">© {new Date().getFullYear()} MAI Tourisme · Groupe Banque Populaire</div></footer>
 {whats&&<a className="whatsapp" href={'https://wa.me/'+whats} aria-label="Assistance WhatsApp"><Headphones/></a>}</>}
 </>
}
