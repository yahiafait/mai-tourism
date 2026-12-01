import Image from 'next/image'
import {Link} from 'react-router-dom'
import {useQuery} from '@tanstack/react-query'
import {ArrowRight,CalendarDays,Compass,Headphones,Search} from 'lucide-react'
import {read,type Destination,type Pack} from '../api'
import {homeDefaults,type HomeContent} from '../content'
import {Busy,Message} from '../components/feedback'
import {ContentCard as Card} from '../components/public'
import {NewsletterForm,TestimonialCarousel,type Testimonial} from '../components/home'
import {DestinationIntro} from '../components/DestinationIntro'
import {services} from '../app/config'
import {useLocale,type MessageKey} from '../i18n'

type PublishedCopy=Testimonial
export function Home() {
 const {t,locale}=useLocale()
 const serviceKeys:Record<string,[MessageKey,MessageKey]>={'/billetterie':['tickets','ticketLabel'],'/voyages':['trips','tripLabel'],'/hadj-omra':['pilgrimage','pilgrimageLabel'],'/evenementiel':['events','eventLabel']}
 const heading=(value:string,key:MessageKey)=>locale==='en'&&content.contentLanguage!=='en'?t(key):value
 const published=useQuery({queryKey:['home-content'],queryFn:()=>read<HomeContent|null>('/content/home')})
 const content=published.data||homeDefaults
 const testimonials=useQuery({queryKey:['testimonials'],queryFn:()=>read<Testimonial[]>('/testimonials')})
 const offers=useQuery({queryKey:['home','packages'],queryFn:()=>read<Pack[]>('/packages')})
 const destinations=useQuery({queryKey:['home','destinations'],queryFn:()=>read<Destination[]>('/destinations')})
 return <>
 <DestinationIntro/>
 <section className="hero"><Image className="hero-photo" src={content.heroImage} alt="" fill priority sizes="100vw"/><div className="wrap hero-copy"><span className="hero-overline">MAI TOURISME · {locale==='en'?'TRAVEL AGENCY':'AGENCE DE VOYAGES'}</span><h1 lang={locale==='en'&&content.contentLanguage!=='en'?'en':content.contentLanguage||'fr'}>{heading(content.heroTitle,'homeHeroTitle')}</h1><p lang={locale==='en'&&content.contentLanguage!=='en'?'en':content.contentLanguage||'fr'}>{heading(content.heroSubtitle,'homeHeroSubtitle')}</p><div className="actions hero-actions"><a className="btn" href="#home-destinations">{locale==='en'?'Discover':'Découvrir'}</a><Link className="btn ghost" to="/destinations">{locale==='en'?'Choose a destination':'Choisir une destination'}</Link></div></div></section>
 <div className="wrap search-offset"><form action="/offres" className="search" role="search"><label>{t('destination')}<input name="q"/></label><label>{t('tripType')}<select name="service"><option value="">{t('allTrips')}</option>{services.map(s=><option key={s.title} value={s.title}>{t(serviceKeys[s.path][0])}</option>)}</select></label><label>{t('departure')}<input name="depart" type="date"/></label><label>{t('travelers')}<input name="voyageurs" type="number" min="1" max="500" defaultValue="1"/></label><label>{t('budget')}<input name="budget" type="number" min="0"/></label><button className="btn" type="submit">{t('search')} <Search size={18}/></button></form></div>
 <section className="wrap section" id="home-destinations"><div className="heading"><div><p className="eyebrow">DESTINATIONS</p><h2>{heading(content.destinationsTitle,'homeDestinationsTitle')}</h2></div><Link to="/destinations">{t('allDestinations')} <ArrowRight size={17}/></Link></div>{destinations.isLoading?<Busy/>:<Message error={destinations.error}/>}<div className="grid cards home-cards">{destinations.data?.map(d=><Card key={d.id} item={d} to={'/destinations/'+d.slug}/>)}</div>{destinations.data?.length===0&&<p className="empty">{t('destinationsEmpty')}</p>}</section>
 <section className="tint"><div className="wrap section"><p className="eyebrow">{t('ourServices')}</p><h2>{heading(content.servicesTitle,'homeServicesTitle')}</h2><div className="grid services">{services.map(s=><Link className="tile" key={s.title} to={s.path}><s.icon size={27}/><h3>{t(serviceKeys[s.path][0])}</h3><p>{t(serviceKeys[s.path][1])}</p><ArrowRight size={17}/></Link>)}</div></div></section>
 <section className="wrap section"><div className="heading"><div><p className="eyebrow">{t('publishedOffers')}</p><h2>{heading(content.offersTitle,'homeOffersTitle')}</h2></div><Link to="/offres">{t('allOffers')} <ArrowRight size={17}/></Link></div>{offers.isLoading?<Busy/>:<Message error={offers.error}/>}<div className="grid cards home-cards">{offers.data?.map(p=><Card key={p.id} item={p} to={'/offres/'+p.slug}/>)}</div>{offers.data?.length===0&&<p className="empty">{t('offersEmpty')}</p>}</section>
 <section className="tint"><div className="wrap section"><p className="eyebrow">{t('whyMai')}</p><h2>{t('clearJourney')}</h2><div className="grid benefits"><div className="benefit"><Headphones size={25}/><h3>{t('benefitAdvisor')}</h3><p>{t('benefitAdvisorText')}</p></div><div className="benefit"><Compass size={25}/><h3>{t('benefitDetails')}</h3><p>{t('benefitDetailsText')}</p></div><div className="benefit"><CalendarDays size={25}/><h3>{t('benefitFollow')}</h3><p>{t('benefitFollowText')}</p></div></div></div></section>
 {testimonials.data?.length?<section className="wrap section"><p className="eyebrow">{t('approvedTestimonials')}</p><h2>{t('travelersSpeak')}</h2><TestimonialCarousel items={testimonials.data}/></section>:null}
 <section className="band"><div className="wrap flexline"><div><p className="eyebrow">{t('business')}</p><h2>{t('businessTitle')}</h2><p>{t('businessText')}</p></div><Link className="btn" to="/evenementiel">{t('prepareEvent')} <ArrowRight size={17}/></Link></div></section>
 <section className="wrap section newsletter-section"><div><p className="eyebrow">{t('newsletter')}</p><h2>{heading(content.newsletterTitle,'homeNewsletterTitle')}</h2><p>{t('newsletterText')}</p></div><NewsletterForm/></section>
 </>
}
