import {useEffect,useId,useRef,useState} from 'react'
import {Link,useLocation,useSearchParams} from 'react-router-dom'
import {useMutation,useQuery} from '@tanstack/react-query'
import {Controller,useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {ArrowRight,BusFront,Plane,Ship,TrainFront} from 'lucide-react'
import {api,kinds,read,type CruiseOffer,type FlightOffer,type Pack} from '../api'
import {Flights} from './Flights'
import {contactSubmissionSchema,submissionSchema,type Submission} from '../forms'
import {Busy,Message} from '../components/feedback'
import {InternationalPhoneInput} from '../components/InternationalPhoneInput'
import {ContentCard as Card} from '../components/public'
import {type Testimonial} from '../components/home'
import {client,useMe} from '../app/query'
import {services} from '../app/config'
import {useLocale,type MessageKey} from '../i18n'

type PublishedCopy=Testimonial
type TicketMode='AVION'|'TRAIN'|'BUS'|'CROISIERE'
function CruiseTicketFields({cruise,initialDate,locale}:{cruise:CruiseOffer;initialDate?:string;locale:'fr'|'en'}){
 const en=locale==='en'
 return <div className="ticket-fields cruise-ticket-fields"><input type="hidden" name="detail_transport" value="CROISIERE"/><input type="hidden" name="detail_trajet" value="Aller simple"/><div className="pair"><label>{en?'Departure port':'Port de départ'}<input name="detail_depart" value={cruise.departurePort} readOnly/></label><label>{en?'Destination':'Destination'}<input name="detail_destination" value={cruise.destination} readOnly/></label></div><div className="pair"><label>{en?'Proposed departure date':'Date de départ souhaitée'}{cruise.departureDates.length?<select name="detail_date" defaultValue={initialDate||cruise.departureDates[0]} required>{cruise.departureDates.map(value=><option key={value} value={value}>{value}</option>)}</select>:<input type="date" name="detail_date" min={new Date().toISOString().slice(0,10)} required/>}</label><label>{en?'Cabin preference':'Cabine souhaitée'}<select name="detail_classe">{(cruise.cabinTypes.length?cruise.cabinTypes:['Cabine intérieure','Vue mer','Balcon','Suite']).map(value=><option key={value} value={value}>{value}</option>)}</select></label></div></div>
}
const ticketModes=[{id:'AVION',icon:Plane,fr:'Avion',en:'Flights',frDetail:'Vols nationaux et internationaux',enDetail:'Domestic and international flights'},{id:'TRAIN',icon:TrainFront,fr:'Train',en:'Rail',frDetail:'Liaisons ferroviaires',enDetail:'Rail journeys'},{id:'BUS',icon:BusFront,fr:'Bus',en:'Bus',frDetail:'Voyages interurbains',enDetail:'Intercity travel'},{id:'CROISIERE',icon:Ship,fr:'Croisière',en:'Cruises',frDetail:'Traversées et séjours en mer',enDetail:'Sailings and sea journeys'}] as const
const serviceKeys:Record<string,[MessageKey,MessageKey]>={'/billetterie':['tickets','ticketLabel'],'/voyages':['trips','tripLabel'],'/hadj-omra':['pilgrimage','pilgrimageLabel'],'/evenementiel':['events','eventLabel']}
export function Presentation(){
 const {t}=useLocale()
 return <>
  <section className="about-hero">
   <div className="wrap about-hero-grid">
    <div className="about-hero-copy">
     <p className="eyebrow">{t('ourAgency')}</p>
     <h1>{t('presentationTitle')}</h1>
     <p className="about-lead">{t('presentationIntro')}</p>
     <div className="actions"><Link className="btn" to="/contact">{t('talkAdvisor')} <ArrowRight size={18}/></Link><Link className="about-quiet-link" to="/destinations">{t('allDestinations')} <ArrowRight size={17}/></Link></div>
    </div>
    <figure className="about-photo"><img src="/images/mai-agence.webp" alt={t('aboutPhotoAlt')} width="1600" height="1200" fetchPriority="high"/><figcaption>{t('aboutPhotoCaption')}</figcaption></figure>
   </div>
  </section>
  <section className="wrap section about-story"><div><p className="eyebrow">{t('aboutStoryLabel')}</p><h2>{t('presentationSupport')}</h2></div><p>{t('presentationSupportText')}</p></section>
  <section className="about-services"><div className="wrap section"><div className="about-section-heading"><p className="eyebrow">{t('ourServices')}</p><h2>{t('aboutServicesTitle')}</h2></div><div className="about-service-grid">{services.map((service,index)=><Link className="about-service-card" key={service.path} to={service.path}><span className="about-service-index">0{index+1}</span><service.icon size={29} strokeWidth={1.7}/><h3>{t(serviceKeys[service.path][0])}</h3><p>{t(serviceKeys[service.path][1])}</p><span className="about-service-arrow" aria-hidden="true"><ArrowRight size={18}/></span></Link>)}</div></div></section>
  <section className="wrap section about-promise"><div className="about-promise-mark" aria-hidden="true">MAI<span>.</span></div><div><p className="eyebrow">{t('aboutCommitmentLabel')}</p><h2>{t('clearRelationship')}</h2><p>{t('clearRelationshipText')}</p><Link className="textlink" to="/devis">{t('talkProject')} <ArrowRight size={17}/></Link></div></section>
 </>
}
const descriptions:Record<string,string>={
 Billetterie:'Avion, train, bus ou croisière : indiquez votre trajet et vos envies, puis recevez une proposition adaptée.',
 Voyages:'Circuits, séjours sur mesure, voyages de groupe ou déplacements professionnels. Construisons votre itinéraire ensemble.',
 'Hadj et Omra':'Découvrez les programmes validés par notre équipe et envoyez votre demande de préinscription.',
 'Événementiel':'Organisez vos congrès, séminaires, excursions et voyages corporate avec notre équipe.',
 Contact:'Écrivez à notre équipe ou retrouvez-nous au 25 bis Boulevard Rachidi, Casablanca.',
 'Demander un devis':'Indiquez-nous vos dates, vos envies et votre budget. Un conseiller vous recontactera.'
}
const descriptionsEn:Record<string,string>={
 Billetterie:'Flights, rail, bus or cruises: share your route and preferences to receive a tailored proposal.',
 Voyages:'Tours, tailored stays, group trips or business travel. Let us build your itinerary together.',
 'Hadj et Omra':'Explore programs approved by our team and send your preregistration request.',
 'Événementiel':'Plan conferences, seminars, excursions and corporate travel with our team.',
 Contact:'Write to our team or visit us at 25 bis Boulevard Rachidi, Casablanca.',
 'Demander un devis':'Tell us your dates, preferences and budget. An advisor will get back to you.'
}
const requestVisuals:Record<string,{image:string;altFr:string;altEn:string;secondary?:string;author?:string;source?:string;license?:'CC BY-SA 4.0'|'CC0'}>={
 'Demander un devis':{image:'/images/destinations/barcelone.webp',secondary:'/images/destinations/grenade.webp',altFr:'Architecture de Barcelone, une des destinations proposées',altEn:'Barcelona architecture, one of the featured destinations'},
 Contact:{image:'/images/mai-agence.webp',altFr:'Façade du siège de Maroc Assistance Internationale à Casablanca',altEn:'Maroc Assistance Internationale office building in Casablanca'},
 Billetterie:{image:'/images/services/billetterie.webp',altFr:'Vue du ciel depuis le hublot d’un avion',altEn:'Sky and aircraft wing seen through a window',author:'Farrah Zakir',source:'https://commons.wikimedia.org/wiki/File:Aeroplane_wing.jpg',license:'CC BY-SA 4.0'},
 Voyages:{image:'/images/destinations/rabat.webp',altFr:'Tour Hassan à Rabat',altEn:'Hassan Tower in Rabat'},
 'Hadj et Omra':{image:'/images/services/hadj-omra.webp',altFr:'La Kaaba et les pèlerins dans la Grande Mosquée de La Mecque',altEn:'The Kaaba and pilgrims at the Grand Mosque in Mecca',author:'Adli Wahid',source:'https://commons.wikimedia.org/wiki/File:The_Kaaba_during_Hajj.jpg',license:'CC BY-SA 4.0'},
 'Événementiel':{image:'/images/services/evenementiel.webp',altFr:'Salle de réunion aménagée pour un séminaire',altEn:'Meeting room arranged for a seminar',author:'Pexels',source:'https://commons.wikimedia.org/wiki/File:Chairs-2181923.jpg',license:'CC0'},
}
export function Service({title}:{title:string}) {
 const {t,locale}=useLocale()
 const description=(locale==='en'?descriptionsEn:descriptions)[title]
 const service=services.find(value=>value.title===title)
 const displayTitle=service?t(serviceKeys[service.path][0]):title==='Demander un devis'?t('quote'):t('contact')
 const [params]=useSearchParams()
 const faq=useQuery({queryKey:['faq',title],queryFn:()=>read<PublishedCopy[]>('/faq?service='+encodeURIComponent(title)),enabled:services.some(service=>service.title===title)})
 const packages=useQuery({queryKey:['service-packages',title],queryFn:()=>read<Pack[]>('/packages?service='+encodeURIComponent(title)),enabled:title==='Hadj et Omra'||title==='Voyages'})
 const visual=requestVisuals[title]
 const [selectedFlight,setSelectedFlight]=useState<FlightOffer|null>(null)
 return <><section className="request-hero"><div className="wrap request-hero-grid"><div className="request-hero-copy"><p className="eyebrow">MAI TOURISME · {t('ourServices')}</p><h1>{displayTitle}</h1><p>{description}</p>{title==='Billetterie'&&<div className="ticket-hero-modes" aria-label={locale==='en'?'Transport options':'Modes de transport'}>{ticketModes.map(option=><span key={option.id}><option.icon size={17} aria-hidden="true"/>{locale==='en'?option.en:option.fr}</span>)}</div>}<a className="btn" href="#request-form">{title==='Contact'?t('contactUs'):t('talkProject')} <ArrowRight size={18}/></a></div><figure className="request-hero-visual"><div className="request-hero-image"><img src={visual.image} alt={locale==='en'?visual.altEn:visual.altFr} width="1440" height="960" fetchPriority="high"/>{visual.secondary&&<img className="request-hero-secondary" src={visual.secondary} alt="" width="360" height="270" aria-hidden="true"/>}</div><figcaption>{visual.source?<>{locale==='en'?'Photo':'Photo'} : <a href={visual.source} target="_blank" rel="noopener noreferrer">{visual.author}</a> · <a href={visual.license==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/by-sa/4.0/'} target="_blank" rel="noopener noreferrer">{visual.license}</a> · {locale==='en'?'cropped and optimized':'recadrée et optimisée'}</>:title==='Contact'?t('aboutPhotoCaption'):''}</figcaption></figure></div></section>{title==='Billetterie'&&<div className="wrap section"><Flights onSelect={setSelectedFlight}/></div>}<section className="wrap section split request-content" key={title}>
 <div className="request-copy"><p className="eyebrow">MAI TOURISME</p><h2>{title==='Contact'?t('ourAgencyLocation'):t('talkProject')}</h2><p>{description}</p>
 {title==='Contact'&&<><a href="mailto:maitourisme@mai.cpm.ma">maitourisme@mai.cpm.ma</a><iframe className="map" title={t('ourAgencyLocation')} loading="lazy" src="https://maps.google.com/maps?q=25%20bis%20Boulevard%20Rachidi%20Casablanca&output=embed"/></>}
  {title==='Billetterie'&&<><div className="ticket-service-note"><p className="eyebrow">{locale==='en'?'FOUR WAYS TO TRAVEL':'QUATRE FAÇONS DE VOYAGER'}</p><h3>{locale==='en'?'Your route, your way':'Votre trajet, à votre façon'}</h3><p>{t('ticketNotice')}</p><div className="ticket-service-icons" aria-hidden="true">{ticketModes.map(option=><option.icon key={option.id} size={23} strokeWidth={1.7}/>)}</div><Link className="textlink" to="/croisieres">{locale==='en'?'Explore maritime cruises':'Découvrir les croisières maritimes'} <ArrowRight size={17}/></Link></div><details><summary>{t('ticketFaq')}</summary><p>{t('ticketFaqAnswer')}</p></details></>}
  {(title==='Hadj et Omra'||title==='Voyages')&&<><h3>{t('publishedPrograms')}</h3><Message error={packages.error}/>{packages.data?.map(p=><Card key={p.id} item={p} to={'/offres/'+p.slug}/>)}{packages.data?.length===0&&<p>{t('programsEmpty')}</p>}</>}
  {title==='Événementiel'&&<div className="service-list"><h3>{t('projectTypes')}</h3><p>{t('projectTypesText')}</p></div>}
 {faq.data?.length?<div><h3>{t('faq')}</h3>{faq.data.map(item=><details key={item.id}><summary lang="fr">{item.title}</summary><p lang="fr">{item.description}</p></details>)}</div>:null}
 </div><SubmissionForm title={title} destinationId={params.get('destination')||undefined} kind={title==='Contact'?'CONTACT':title==='Billetterie'?'BILLETTERIE':'DEVIS'} flightOffer={selectedFlight||undefined} requestPage/></section></>
}
function MaritimeInquiryFields({locale}:{locale:'fr'|'en'}) {
 const en=locale==='en'
 return <div className="ticket-fields cruise-ticket-fields"><input type="hidden" name="detail_transport" value="CROISIERE"/><input type="hidden" name="detail_trajet" value="Aller simple"/><div className="ticket-field-heading"><p className="eyebrow">{en?'YOUR MARITIME JOURNEY':'VOTRE VOYAGE EN MER'}</p><h4>{en?'Tell us where you want to go':'Indiquez-nous où vous souhaitez aller'}</h4><p>{en?'We will look for a suitable sailing and contact you with a proposal.':'Nous rechercherons une traversée adaptée et vous recontacterons avec une proposition.'}</p></div><div className="pair"><label>{en?'Departure city or port':'Ville ou port de départ'}<input name="detail_depart" required maxLength={100} placeholder={en?'E.g. Casablanca':'Ex. Casablanca'}/></label><label>{en?'Destination or desired route':'Destination ou itinéraire souhaité'}<input name="detail_destination" required maxLength={100} placeholder={en?'E.g. Barcelona':'Ex. Barcelone'}/></label></div><div className="pair"><label>{en?'Preferred departure date (optional)':'Date de départ souhaitée (facultatif)'}<input name="detail_date" type="date"/></label><label>{en?'Preferred return date (optional)':'Date de retour souhaitée (facultatif)'}<input name="detail_retour" type="date"/></label></div><div className="pair"><label>{en?'Desired duration (optional)':'Durée souhaitée (facultatif)'}<input name="detail_duree" maxLength={80} placeholder={en?'E.g. one week':'Ex. une semaine'}/></label><label>{en?'Cabin preference (optional)':'Préférence de cabine (facultatif)'}<select name="detail_classe" defaultValue="À définir"><option value="À définir">{en?'To be discussed':'À définir ensemble'}</option><option value="Cabine intérieure">{en?'Inside cabin':'Cabine intérieure'}</option><option value="Vue mer">{en?'Ocean view':'Vue mer'}</option><option value="Balcon">{en?'Balcony':'Balcon'}</option><option value="Suite">Suite</option></select></label></div></div>
}

function FlightTicketFields({offer,locale}:{offer:FlightOffer;locale:'fr'|'en'}) {
 const en=locale==='en',outbound=offer.slices[0],inbound=offer.slices[1]
 const cabin:Record<string,string>={economy:'Économique',premium_economy:'Économique premium',business:'Affaires',first:'Première'}
 if(offer.provider==='serpapi')return <div className="ticket-fields flight-ticket-selection"><p className="eyebrow">{en?'GOOGLE FLIGHTS RESULT':'RÉSULTAT GOOGLE FLIGHTS'}</p><strong>{offer.airline||'Google Flights'} · {outbound.segments[0].origin} → {outbound.segments.at(-1)?.destination}</strong><p>{en?'Indicative search result. Our team will check the full route, price and availability before sending a proposal. No ticket is confirmed.':'Résultat de recherche indicatif. Notre équipe vérifiera le trajet complet, le prix et la disponibilité avant de faire une proposition. Aucun billet n’est confirmé.'}</p><input type="hidden" name="detail_transport" value="AVION"/><input type="hidden" name="detail_depart" value={outbound.segments[0].origin}/><input type="hidden" name="detail_destination" value={outbound.segments.at(-1)?.destination||''}/><input type="hidden" name="detail_date" value={outbound.segments[0].departure.slice(0,10)}/><input type="hidden" name="detail_trajet" value={offer.requestedReturnDate?'Aller-retour':'Aller simple'}/><input type="hidden" name="detail_classe" value={cabin[offer.cabin||'economy']||'Économique'}/><input type="hidden" name="detail_retour" value={offer.requestedReturnDate||''}/><input type="hidden" name="detail_compagnie" value={offer.airline||'Information non disponible'}/><input type="hidden" name="detail_vol" value={outbound.segments.map(segment=>segment.flightNumber).filter(Boolean).join(', ')}/><input type="hidden" name="detail_source" value="Google Flights via SerpApi · prix indicatif non revérifié"/><input type="hidden" name="detail_prix_indicatif" value={offer.totalAmount.toFixed(2)+' '+offer.currency}/></div>
 return <div className="ticket-fields flight-ticket-selection"><p className="eyebrow">{en?'SELECTED FLIGHT':'VOL SÉLECTIONNÉ'}</p><strong>{offer.airline||offer.provider} · {outbound.segments[0].origin} → {outbound.segments.at(-1)?.destination}</strong><p>{en?'Fare and availability will be checked again when you send the request. This is not a confirmed ticket.':'Le tarif et la disponibilité seront revérifiés à l’envoi de votre demande. Ceci n’est pas un billet confirmé.'}</p><input type="hidden" name="detail_offer_id" value={offer.id}/><input type="hidden" name="detail_offer_amount" value={offer.totalAmount.toFixed(2)}/><input type="hidden" name="detail_offer_currency" value={offer.currency}/><input type="hidden" name="detail_transport" value="AVION"/><input type="hidden" name="detail_depart" value={outbound.segments[0].origin}/><input type="hidden" name="detail_destination" value={outbound.segments.at(-1)?.destination||''}/><input type="hidden" name="detail_date" value={outbound.segments[0].departure.slice(0,10)}/><input type="hidden" name="detail_trajet" value={inbound?'Aller-retour':'Aller simple'}/><input type="hidden" name="detail_classe" value={cabin[offer.cabin||'economy']||'Économique'}/>{inbound&&<input type="hidden" name="detail_retour" value={inbound.segments[0].departure.slice(0,10)}/>}</div>
}

export function SubmissionForm({title,kind,packageId,destinationId,departureId,cruise,initialDate,initialTravelers,requestPage=false,maritimeInquiry=false,flightOffer}:{title:string;kind:keyof typeof kinds;packageId?:string;destinationId?:string;departureId?:string;cruise?:CruiseOffer;initialDate?:string;initialTravelers?:number;requestPage?:boolean;maritimeInquiry?:boolean;flightOffer?:FlightOffer}) {
 const {t,locale}=useLocale()
 const L=(fr:string,en:string)=>locale==='en'?en:fr
 const [ticketMode,setTicketMode]=useState<TicketMode>(cruise||maritimeInquiry?'CROISIERE':'AVION')
 const [ticketRoute,setTicketRoute]=useState('Aller-retour')
 const formId=useId()
 const formRef=useRef<HTMLFormElement>(null)
 const location=useLocation()
 const me=useMe()
 const schema=kind==='CONTACT'?contactSubmissionSchema:submissionSchema
 const {register,control,handleSubmit,reset,setValue,getFieldState,formState:{errors}}=useForm<Submission>({resolver:zodResolver(schema)})
 const mutation=useMutation({mutationFn:(data:Submission&{details:Record<string,FormDataEntryValue>})=>api.post('/requests',{...data,service:title,kind,packageId,destinationId,departureId,cruiseId:cruise?.id}),onSuccess:()=>{reset({name:me.data?.name||'',email:me.data?.email||'',phone:me.data?.phone||'',message:'',consent:false,website:''});void client.invalidateQueries({queryKey:['mine-history']})}})
 useEffect(()=>{
  if(!me.data)return
  for(const field of ['name','email','phone'] as const)if(!getFieldState(field).isDirty)setValue(field,me.data[field]||'')
 },[me.data,getFieldState,setValue])
 useEffect(()=>{
  if(kind==='RESERVATION'&&me.data&&new URLSearchParams(location.search).get('booking')==='1')formRef.current?.scrollIntoView({block:'start'})
 },[kind,me.data,location.search])
 if(kind==='RESERVATION'&&!me.data){const search=new URLSearchParams(location.search);search.set('booking','1');return <p><Link className="textlink" to={'/espace-client?returnTo='+encodeURIComponent(location.pathname+'?'+search)}>{t('loginBooking')}</Link></p>}
 return <form ref={formRef} id={requestPage?'request-form':undefined} className={'panel form'+(requestPage?' request-form':'')} onSubmit={event=>{mutation.reset();const details=Object.fromEntries([...new FormData(event.currentTarget)].filter(([key])=>key.startsWith('detail_')));void handleSubmit(values=>mutation.mutate({...values,details}))(event)}}>
 <h3>{cruise?L('Demander une proposition pour cette croisière','Request a proposal for this cruise'):maritimeInquiry?L('Votre demande de voyage en mer','Your maritime travel request'):kind==='RESERVATION'?t('yourBooking'):t('yourRequest')}</h3>
 <label>{t('name')}<input required autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name?formId+'-name':undefined} {...register('name')}/>{errors.name&&<small id={formId+'-name'}>{t('nameError')}</small>}</label>
 <label>{t('email')}<input required type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email?formId+'-email':undefined} {...register('email')}/>{errors.email&&<small id={formId+'-email'}>{t('emailError')}</small>}</label>
 <label>{t('phone')}<Controller name="phone" control={control} render={({field})=><InternationalPhoneInput {...field} value={field.value||''} locale={locale} required invalid={!!errors.phone} describedBy={errors.phone?formId+'-phone':undefined}/ >}/>{errors.phone&&<small id={formId+'-phone'}>{t('phoneError')}</small>}</label>
 {kind==='BILLETTERIE'&&(flightOffer?<FlightTicketFields offer={flightOffer} locale={locale}/>:cruise?<CruiseTicketFields cruise={cruise} initialDate={initialDate} locale={locale}/>:maritimeInquiry?<MaritimeInquiryFields locale={locale}/>:<div className="ticket-fields"><div className="ticket-field-heading"><p className="eyebrow">{L('VOTRE MODE DE VOYAGE','YOUR TRAVEL MODE')}</p><h4>{L('Comment souhaitez-vous voyager ?','How would you like to travel?')}</h4></div><div className="ticket-mode-grid" role="group" aria-label={L('Mode de transport','Transport mode')}>{ticketModes.map(option=><button type="button" key={option.id} className={'ticket-mode'+(ticketMode===option.id?' selected':'')} aria-pressed={ticketMode===option.id} onClick={()=>setTicketMode(option.id)}><option.icon size={25} strokeWidth={1.8} aria-hidden="true"/><strong>{L(option.fr,option.en)}</strong><small>{L(option.frDetail,option.enDetail)}</small></button>)}</div><input type="hidden" name="detail_transport" value={ticketMode}/><div className="ticket-route-fields"><div className="pair"><label>{ticketMode==='CROISIERE'?L('Port de départ','Departure port'):L('Ville de départ','Departure city')}<input name="detail_depart" required maxLength={100} placeholder={L('Ex. Casablanca','E.g. Casablanca')}/></label><label>{ticketMode==='CROISIERE'?L('Destination ou itinéraire','Destination or itinerary'):t('destination')}<input name="detail_destination" required maxLength={100} placeholder={ticketMode==='CROISIERE'?L('Ex. Méditerranée','E.g. Mediterranean'):L('Ex. Rabat','E.g. Rabat')}/></label></div><label>{t('route')}<select name="detail_trajet" value={ticketRoute} onChange={event=>setTicketRoute(event.target.value)}><option value="Aller-retour">{t('roundTrip')}</option><option value="Aller simple">{t('oneWay')}</option></select></label><div className="pair"><label>{ticketMode==='CROISIERE'?L('Date d’embarquement','Boarding date'):L('Date de départ','Departure date')}<input name="detail_date" type="date" required/></label><label>{ticketMode==='CROISIERE'?L('Date de débarquement','Disembarkation date'):t('returnDate')}<input name="detail_retour" type="date" required={ticketRoute==='Aller-retour'}/></label></div><label>{ticketMode==='CROISIERE'?L('Type de cabine','Cabin type'):ticketMode==='AVION'?t('travelClass'):L('Confort souhaité','Preferred comfort')}<select name="detail_classe" key={ticketMode}>{(ticketMode==='AVION'?[['Économique',t('economy')],['Affaires',t('businessClass')],['Première',t('firstClass')]]:ticketMode==='TRAIN'?[['Seconde',L('2e classe','Second class')],['Première',L('1re classe','First class')]]:ticketMode==='BUS'?[['Standard','Standard'],['Confort',L('Confort','Comfort')]]:[['Cabine intérieure',L('Cabine intérieure','Inside cabin')],['Vue mer',L('Vue mer','Ocean view')],['Balcon',L('Balcon','Balcony')],['Suite','Suite']]).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label></div></div>)}
  {title==='Événementiel'&&<><label>{t('eventType')}<select name="detail_type" required>{['Séminaire','Congrès','Voyage d’affaires','Incentive','Autre'].map((value,index)=><option key={value} value={value}>{t((['seminar','congress','businessTrip','incentive','other'] as const)[index])}</option>)}</select></label><label>{t('company')}<input name="detail_societe" required maxLength={160}/></label><label>{t('preferredPlace')}<input name="detail_lieu" maxLength={160}/></label><label>{t('preferredDate')}<input name="detail_date" type="date"/></label></>}
 {(kind==='RESERVATION'||kind==='BILLETTERIE'||title==='Événementiel')&&<label>{title==='Événementiel'?t('participants'):t('travelers')}<input key={flightOffer?.id||"manual"} name="detail_voyageurs" type="number" min="1" max="500" defaultValue={flightOffer?.passengerCount||initialTravelers||1} readOnly={!!flightOffer} required/></label>}
 {kind==='CONTACT'&&<label>{t('subject')}<input name="detail_sujet" required maxLength={160}/></label>}
 <label>{kind==='BILLETTERIE'?t('preferences'):t('message')}<textarea required rows={4} aria-invalid={!!errors.message} aria-describedby={errors.message?formId+'-message':undefined} {...register('message')}/>{errors.message&&<small id={formId+'-message'}>{t('messageError')}</small>}</label>
  {kind==='CONTACT'&&<label className="check"><input required type="checkbox" aria-invalid={!!errors.consent} aria-describedby={errors.consent?formId+'-consent':undefined} {...register('consent')}/> {t('consentText')} {errors.consent&&<small id={formId+'-consent'}>{t('consentError')}</small>}</label>}
 <label className="trap" aria-hidden="true">{t('website')}<input tabIndex={-1} autoComplete="off" {...register('website')}/></label>
 <button className="btn" disabled={mutation.isPending}>{mutation.isPending?t('sending'):t('send')}</button>
 {mutation.isSuccess&&<p className="success" role="status">{t('requestSuccess')}</p>}<Message error={mutation.error}/>
 </form>
}




