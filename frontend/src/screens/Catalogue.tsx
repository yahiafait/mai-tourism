import {useEffect,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {useQuery} from '@tanstack/react-query'
import {api,date,money,read,type Article,type Destination,type Pack} from '../api'
import {Busy,Message} from '../components/feedback'
import {ContentCard as Card,Intro} from '../components/public'
import {ImageGallery} from '../components/destinations'
import {optimizedImage} from '../image'
import {services} from '../app/config'
import {SubmissionForm} from './Service'
import {useLocale,type MessageKey} from '../i18n'

export function Catalogue({kind}:{kind:'destinations'|'packages'|'articles'}) {
 const {t,locale}=useLocale()
 const [params,setParams]=useSearchParams()
 const [limit,setLimit]=useState(9)
 const q=params.get('q')||''
 const service=params.get('service')||''
 const budget=params.get('budget')||''
 const depart=params.get('depart')||''
 const voyageurs=params.get('voyageurs')||'' 
 const query=useQuery({queryKey:[kind,q,service,budget,depart,voyageurs],queryFn:()=>read<(Destination|Pack|Article)[]>('/'+kind+'?'+new URLSearchParams({q,service,budget,depart,voyageurs}))})
 const titles:Record<typeof kind,MessageKey>={destinations:'destinations',packages:'offers',articles:'news'}
 const serviceKeys:Record<string,MessageKey>={'/billetterie':'tickets','/voyages':'trips','/hadj-omra':'pilgrimage','/evenementiel':'events'}
 return <><Intro label="MAI TOURISME" title={t(titles[kind])} text={t('prepareTrip')}/><section className="wrap section">
 {kind!=='articles'&&<form className="inlineform" key={kind+params.toString()} onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);setLimit(9);setParams(Object.fromEntries([...form].map(([k,v])=>[k,String(v)])))}}><label>{t('search')}<input name="q" defaultValue={q}/></label>{kind==='packages'&&<><label>{t('type')}<select name="service" defaultValue={service}><option value="">{t('all')}</option>{services.map(s=><option key={s.title} value={s.title}>{t(serviceKeys[s.path])}</option>)}</select></label><label>{t('maxBudget')}<input type="number" min="0" name="budget" defaultValue={budget}/></label><label>{t('fromDeparture')}<input type="date" name="depart" defaultValue={depart}/></label><label>{t('travelers')}<input type="number" name="voyageurs" min={1} max={500} defaultValue={voyageurs}/></label></>}<button className="btn">{t('filter')}</button>{params.toString()&&<button className="btn secondary" type="button" onClick={()=>setParams({})}>{locale==='en'?'Clear filters':'Effacer les filtres'}</button>}</form>}
 {query.isLoading?<Busy/>:<Message error={query.error}/>}
 {query.data?.length===0&&<p className="empty">{t('noResult')}</p>}
 <div className="grid cards">{query.data?.slice(0,limit).map(item=><Card key={item.id} item={item} to={(kind==='packages'?'/offres':kind==='articles'?'/actualites':'/destinations')+'/'+item.slug}/>)}</div>
 {(query.data?.length||0)>limit&&<button className="btn" onClick={()=>setLimit(limit+9)}>{t('showMore')}</button>}
 </section></>
}
function usePageMetadata(title?:string,description?:string){
 useEffect(()=>{
  if(!title||!description)return
  document.title=title+' | MAI Tourisme'
  const values:Record<string,string>={'meta[name="description"]':description,'meta[property="og:title"]':title,'meta[property="og:description"]':description}
  const original=Object.keys(values).map(selector=>({element:document.querySelector<HTMLMetaElement>(selector),selector}))
  const previous=original.map(({element})=>element?.content)
  original.forEach(({element,selector})=>{if(element)element.content=values[selector]})
  return ()=>original.forEach(({element},index)=>{if(element&&previous[index]!==undefined)element.content=previous[index]})
 },[title,description])
}
export function Detail({kind}:{kind:'packages'|'articles'}) {
 const {t}=useLocale()
 const {slug}=useParams()
 const [searchParams]=useSearchParams()
 const query=useQuery({queryKey:[kind,slug],queryFn:()=>read<Pack|Article>('/'+kind+'/'+encodeURIComponent(slug||''))})
 const [booking,setBooking]=useState(searchParams.get('booking')==='1')
 const [selectedDeparture,setSelectedDeparture]=useState('')
 const item=query.data
 usePageMetadata(item?.title,item?.description)
 useEffect(()=>{setBooking(searchParams.get('booking')==='1');setSelectedDeparture('')},[slug,searchParams])
 if(!item)return <section className="wrap section">{query.isLoading?<Busy/>:<Message error={query.error}/>}</section>
 return <><Intro label={'service'in item?item.service:t('news')} title={item.title} text={item.description} language={item.contentLanguage||'fr'}/><section className="wrap section offer-detail">{'price'in item?<ImageGallery key={item.id} title={item.title} image={item.image} gallery={item.gallery}/>:<img className="detail-image" src={optimizedImage(item.image)} alt={item.title} decoding="async" width="960" height="640"/>}
  {'body'in item&&<><p className="prose" lang={item.contentLanguage||'fr'}>{item.body}</p><button className="btn secondary" onClick={()=>{if(navigator.share)void navigator.share({title:item.title,url:location.href}).catch(()=>{});else void navigator.clipboard.writeText(location.href).then(()=>window.alert(t('linkCopied')))}}>{t('shareArticle')}</button></>}
  {'price'in item&&<><div className="offer-summary"><p className="price">{money(Math.round(item.price*(100-item.discount)/100))} · {item.days} {t('days')}</p><p>{item.remaining} {t('remaining')}</p>{item.departure&&!item.departures?.length&&<p>{t('departure')} : {date(item.departure)}</p>}</div>
   <div className="grid adminlists">{([['itinerary',item.itinerary],['hotel',item.hotel],['included',item.inclusions],['excluded',item.exclusions],['conditions',item.conditions]] as const).filter(([,value])=>value).map(([key,value])=><div className="panel" key={key}><h3>{t(key)}</h3><p className="prose" lang={item.contentLanguage||'fr'}>{value}</p></div>)}</div>
   {!!item.departures?.length&&<fieldset className="departure-choice"><legend>{t('chooseDeparture')}</legend>{item.departures.map(departure=><label key={departure.id} className="check"><input type="radio" name="departure" value={departure.id} checked={(selectedDeparture||item.departures?.find(value=>(value.remaining||0)>0)?.id)===departure.id} disabled={!departure.remaining} onChange={()=>setSelectedDeparture(departure.id)}/>{date(departure.date)} · {departure.remaining} {t('remaining')}</label>)}</fieldset>}
   <button className="btn" disabled={item.remaining===0} onClick={()=>setBooking(true)}>{t('requestBooking')}</button>
   {booking&&<SubmissionForm key={item.id+(selectedDeparture||'')} title={item.service} kind="RESERVATION" packageId={item.id} departureId={item.departures?.length?(selectedDeparture||item.departures.find(value=>(value.remaining||0)>0)?.id):undefined}/>}
  </>}
 </section></>
}
