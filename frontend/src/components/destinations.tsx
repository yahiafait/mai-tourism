import {useEffect,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {useQuery} from '@tanstack/react-query'
import {money,read,type Destination} from '../api'
import {optimizedImage} from '../image'
import {Busy,Message} from './feedback'
import {ContentCard,Intro} from './public'
import {useLocale} from '../i18n'

type SearchResult={rows:Destination[];total:number;page:number}
type Filters={countries:string[];regions:string[]}
const photoCredits:Record<string,{author:string;source:string;altFr:string;altEn:string}>={
 '/images/destinations/marrakech-jemaa-el-fna.jpg':{author:'Herokk',source:'https://commons.wikimedia.org/wiki/File:Jemaa_el-Fnaa_Marrakech_at_sunset.jpg',altFr:'Place Jemaa el-Fna à Marrakech au coucher du soleil',altEn:'Jemaa el-Fnaa square in Marrakech at sunset'},
 '/images/destinations/casablanca.webp':{author:'Oussama Hamama',source:'https://commons.wikimedia.org/wiki/File:Whispers_of_Gold_-_Hassan_II_Mosque_at_Dusk.jpg',altFr:'Mosquée Hassan II à Casablanca',altEn:'Hassan II Mosque in Casablanca'},
 '/images/destinations/agadir.webp':{author:'Mwintirew',source:'https://commons.wikimedia.org/wiki/File:Coastal_city_of_Agadir.jpg',altFr:'Vue panoramique de la ville et de la baie d’Agadir',altEn:'Panoramic view of Agadir city and bay'},
 '/images/destinations/barcelone-quartier-gothique.webp':{author:'Marta Araújo',source:'https://commons.wikimedia.org/wiki/File:Gothic_Quarter,_Barcelona.JPG',altFr:'Ruelle du quartier gothique de Barcelone',altEn:'Street in Barcelona’s Gothic Quarter'},
 '/images/destinations/grenade-alhambra.webp':{author:'Robert Bovington',source:'https://commons.wikimedia.org/wiki/File:Alhambra_Granada_panorama.jpg',altFr:'Panorama de l’Alhambra à Grenade',altEn:'Panoramic view of the Alhambra in Granada'},
 '/images/destinations/agadir-kasbah.webp':{author:'Mwintirew',source:'https://commons.wikimedia.org/wiki/File:Kasbah_of_Agadir_Oufella.jpg',altFr:'Kasbah d’Agadir Oufella',altEn:'Kasbah of Agadir Oufella'},
 '/images/destinations/casablanca-centre.webp':{author:'Karim Achalhi',source:'https://commons.wikimedia.org/wiki/File:Downtown,_Casablanca.jpg',altFr:'Centre de Casablanca de nuit',altEn:'Downtown Casablanca at night'},
 '/images/destinations/chefchaouen-ruelle.webp':{author:'Allenfleming',source:'https://commons.wikimedia.org/wiki/File:Chefchaouen_(Blue_City).jpg',altFr:'Ruelle bleue de Chefchaouen',altEn:'Blue alley in Chefchaouen'},
 '/images/destinations/marrakech-koutoubia.webp':{author:'Philippe Salgarolo',source:'https://commons.wikimedia.org/wiki/File:Marrakech_Koutoubia.jpg',altFr:'Mosquée Koutoubia à Marrakech',altEn:'Koutoubia Mosque in Marrakech'},
 '/images/destinations/rabat-oudayas.webp':{author:'Steven Lek',source:'https://commons.wikimedia.org/wiki/File:Kasbah_des_Oudaias_Rabat.jpg',altFr:'Ruelle de la kasbah des Oudayas à Rabat',altEn:'Street in the Kasbah of the Udayas in Rabat'},
 '/images/destinations/italie-cinque-terre.webp':{author:'Mgrueva',source:'https://commons.wikimedia.org/wiki/File:Cinque_Terre,_Italy.JPG',altFr:'Village côtier des Cinque Terre en Italie',altEn:'Coastal village in Cinque Terre, Italy'},
 '/images/destinations/istanbul-bosphore.webp':{author:'Maurice Flesier',source:'https://commons.wikimedia.org/wiki/File:Bosphorus_view_from_Galata_Tower.jpg',altFr:'Vue sur le Bosphore depuis la tour de Galata',altEn:'Bosphorus from Galata Tower'},
 '/images/destinations/dolomites-paysage.webp':{author:'Mona Hassan Abo-Abda',source:'https://commons.wikimedia.org/wiki/File:Dolomites.jpg',altFr:'Montagnes des Dolomites en Italie',altEn:'Dolomites mountains in Italy'},
}

export function DestinationCatalogue(){
 const {t,locale}=useLocale()
 const [params,setParams]=useSearchParams()
 const queryString=params.toString()
 const page=Math.max(1,Number(params.get('page'))||1)
 const results=useQuery({queryKey:['destinations-search',queryString],queryFn:()=>read<SearchResult>('/destinations/search?'+queryString)})
 const currentPage=results.data?.page||page
 const filters=useQuery({queryKey:['destinations-filters'],queryFn:()=>read<Filters>('/destinations/filters')})
 function changePage(next:number){const values=new URLSearchParams(params);values.set('page',String(next));setParams(values)}
 return <><Intro label="DESTINATIONS" title={t('whereGo')} text={t('destinationsIntro')}/><section className="wrap section">
  <form className="catalogue-filters" key={queryString.replace(/&?page=\d+/,'')} onSubmit={event=>{event.preventDefault();const values=new URLSearchParams();new FormData(event.currentTarget).forEach((value,key)=>{if(String(value).trim())values.set(key,String(value).trim())});values.set('page','1');setParams(values)}}>
   <label>{t('search')}<input name="q" defaultValue={params.get('q')||''} placeholder={t('destinationSearch')}/></label>
   <label>{t('country')}<select key={filters.data?.countries.join('|')||''} name="country" defaultValue={params.get('country')||''}><option value="">{t('allCountries')}</option>{filters.data?.countries.map(value=><option key={value}>{value}</option>)}</select></label>
   <label>{t('region')}<select key={filters.data?.regions.join('|')||''} name="region" defaultValue={params.get('region')||''}><option value="">{t('allRegions')}</option>{filters.data?.regions.map(value=><option key={value}>{value}</option>)}</select></label>
   <label>{t('minimumPrice')}<input name="minPrice" type="number" min="0" defaultValue={params.get('minPrice')||''}/></label>
   <label>{t('maximumPrice')}<input name="maxPrice" type="number" min="0" defaultValue={params.get('maxPrice')||''}/></label>
   <label>{t('minimumDays')}<input name="minDays" type="number" min="1" defaultValue={params.get('minDays')||''}/></label>
   <label>{t('maximumDays')}<input name="maxDays" type="number" min="1" defaultValue={params.get('maxDays')||''}/></label>
   <label>{t('sort')}<select name="sort" defaultValue={params.get('sort')||'title'}><option value="title">{t('nameAsc')}</option><option value="title-desc">{t('nameDesc')}</option><option value="country">{t('country')}</option></select></label>
   <button className="btn" type="submit">{t('filter')}</button>
   {queryString&&<button className="btn secondary" type="button" onClick={()=>setParams({})}>{locale==='en'?'Clear filters':'Effacer les filtres'}</button>}
  </form>
  {results.isLoading?<Busy/>:<Message error={results.error}/>}
  {results.data&&<><p className="result-count">{results.data.total} destination{results.data.total===1?'':'s'}</p><div className="grid cards">{results.data.rows.map(item=><ContentCard key={item.id} item={item} to={'/destinations/'+item.slug}/>)}</div>{results.data.total===0&&<p className="empty">{t('destinationEmpty')}</p>}<nav className="pagination" aria-label={t('destinations')}><button className="btn secondary small" disabled={currentPage<=1} onClick={()=>changePage(currentPage-1)}>{t('previous')}</button><span>{t('page')} {currentPage} {t('of')} {Math.max(1,Math.ceil(results.data.total/9))}</span><button className="btn secondary small" disabled={currentPage*9>=results.data.total} onClick={()=>changePage(currentPage+1)}>{t('next')}</button></nav></>}
 </section></>
}

export function DestinationDetail(){
 const {t}=useLocale()
 const {slug}=useParams()
 const query=useQuery({queryKey:['destination',slug],queryFn:()=>read<Destination>('/destinations/'+encodeURIComponent(slug||''))})
 const item=query.data
 const similar=useQuery({queryKey:['destination-similar',item?.country],queryFn:()=>read<SearchResult>('/destinations/search?country='+encodeURIComponent(item?.country||'')),enabled:!!item})
 useEffect(()=>{if(!item)return;document.title=(item.seoTitle||item.title)+' | MAI Tourisme';const meta=document.querySelector<HTMLMetaElement>('meta[name="description"]');if(meta)meta.content=item.seoDescription||item.description.slice(0,160)},[item])
 if(!item)return <section className="wrap section">{query.isLoading?<Busy/>:<Message error={query.error}/>}</section>
 return <><Intro label={[item.country,item.region].filter(Boolean).join(' · ')} title={item.title} text={item.description} language={item.contentLanguage||'fr'}/><section className="wrap section destination-detail">
  <ImageGallery key={item.id} title={item.title} image={item.image} gallery={item.gallery}/>
  <div className="destination-copy"><h2>{t('discoverDestination')} {item.title}</h2><p lang={item.contentLanguage||'fr'}>{item.description}</p>{item.highlights&&<><h3>{t('highlights')}</h3><p className="prose" lang={item.contentLanguage||'fr'}>{item.highlights}</p></>}{item.practicalInfo&&<><h3>{t('practicalInfo')}</h3><p className="prose" lang={item.contentLanguage||'fr'}>{item.practicalInfo}</p></>}{typeof item.fromPrice==='number'&&<p>{t('priceFrom')} {money(item.fromPrice)}</p>}<Link className="btn" to={'/devis?destination='+item.id}>{t('quote')}</Link></div>
  <div className="destination-related"><h2>{t('associatedTrips')}</h2>{item.packages?.length?<div className="grid cards">{item.packages.map(pack=><ContentCard key={pack.id} item={pack} to={'/offres/'+pack.slug}/>)}</div>:<p className="empty">{t('associatedEmpty')}</p>}</div>
  {similar.data?.rows.some(other=>other.id!==item.id)&&<div className="destination-related"><h2>{t('similarDestinations')}</h2><div className="grid cards">{similar.data.rows.filter(other=>other.id!==item.id).slice(0,3).map(other=><ContentCard key={other.id} item={other} to={'/destinations/'+other.slug}/>)}</div></div>}
 </section></>
}

export function ImageGallery({title,image,gallery}:{title:string;image:string;gallery?:string[]}){
 const {t,locale}=useLocale()
 const [index,setIndex]=useState(0)
 const pictures=[...new Set([image,...(gallery||[])].filter(Boolean))]
 const credit=photoCredits[pictures[index]]
 const show=(step:number)=>setIndex(current=>(current+step+pictures.length)%pictures.length)
 return <div className="destination-gallery" tabIndex={pictures.length>1?0:undefined} onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'){event.preventDefault();show(-1)}if(event.key==='ArrowRight'){event.preventDefault();show(1)}}} aria-label={t('galleryImages')+' '+title}>
  <div className="gallery-stage"><img className="detail-image" src={optimizedImage(pictures[index]||image)} alt={credit?(locale==='en'?credit.altEn:credit.altFr):title} decoding="async" width="960" height="640"/>{pictures.length>1&&<><button type="button" className="gallery-arrow previous" aria-label={t('previousImage')} onClick={()=>show(-1)}>‹</button><button type="button" className="gallery-arrow next" aria-label={t('nextImage')} onClick={()=>show(1)}>›</button><span className="gallery-counter" aria-live="polite">{index+1} / {pictures.length}</span></>}</div>
  {credit&&<p className="photo-credit">Photo : <a href={credit.source} target="_blank" rel="noopener noreferrer">{credit.author}</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · {locale==='en'?'cropped and optimized':'recadrée et optimisée'}</p>}
  {pictures.length>1&&<div className="gallery-thumbs" role="group" aria-label={t('galleryImages')+' '+title}>{pictures.map((value,position)=><button type="button" key={value+position} className={position===index?'selected':''} aria-label={t('showImage')+' '+(position+1)} aria-pressed={position===index} onClick={()=>setIndex(position)}><img src={optimizedImage(value)} alt="" loading="lazy" decoding="async" width="120" height="80"/></button>)}</div>}
 </div>
}
